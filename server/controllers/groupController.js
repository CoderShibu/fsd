const mongoose = require("mongoose");
const Group = require("../models/Group");
const User = require("../models/User");
const Expense = require("../models/Expense");

// Create a new group
exports.createGroup = async (req, res) => {
  try {
    const { name, description, members, currency } = req.body;

    console.log("Creating group - received members:", JSON.stringify(members));

    if (!name) {
      return res.status(400).json({ message: "Group name is required" });
    }

    // Parse members - accept as array of strings (names) or comma-separated string
    // Store names directly as strings, no ObjectId conversion needed
    let memberNames = [];
    
    if (members) {
      if (Array.isArray(members)) {
        // Handle array of member names
        memberNames = members
          .map(m => {
            // Handle if it's an object with a user/name field
            if (typeof m === 'object' && m !== null) {
              return String(m.user || m.name || m).trim();
            }
            return String(m).trim();
          })
          .filter(m => m && m.length > 0 && m !== 'undefined' && m !== 'null');
      } else if (typeof members === 'string') {
        // Handle comma-separated string
        memberNames = members
          .split(',')
          .map(m => m.trim())
          .filter(m => m.length > 0);
      }
    }

    // Remove duplicates
    memberNames = [...new Set(memberNames)];

    // Get current user's name/email for admin
    const currentUser = await User.findById(req.userId).select("name email").lean();
    const adminName = currentUser?.name || currentUser?.email || String(req.userId);

    // Remove current user from members list if included (they're already admin)
    memberNames = memberNames.filter(name => {
      const normalizedName = name.toLowerCase().trim();
      const normalizedAdmin = adminName.toLowerCase().trim();
      return normalizedName !== normalizedAdmin;
    });

    console.log("Creating group with member names:", memberNames);

    // Build members array with names as strings
    const membersArray = [
      {
        user: adminName, // Store admin name as string
        role: "admin",
      }
    ];

    // Add all member names as strings
    for (const memberName of memberNames) {
      membersArray.push({
        user: memberName, // Store as string, not ObjectId
        role: "member",
      });
    }

    console.log("Final members array:", membersArray);

    // Ensure all members have string values (not ObjectIds)
    const validatedMembersArray = membersArray.map(member => ({
      user: String(member.user), // Force to string
      role: String(member.role || "member")
    }));

    console.log("Validated members array (all strings):", validatedMembersArray);

    // Create group with member names as strings
    const group = new Group({
      name,
      description: description || "",
      currency: currency || "INR",
      members: validatedMembersArray,
    });

    // Validate before saving to catch any issues early
    try {
      await group.validate();
    } catch (validationError) {
      console.error("Group validation error:", validationError);
      return res.status(400).json({ 
        message: `Validation failed: ${validationError.message}` 
      });
    }

    await group.save();

    // Add group to current user
    await User.findByIdAndUpdate(req.userId, {
      $push: { groups: group._id },
    });

    // Return group with member names (already stored as strings, no population needed)
    res.status(201).json({
      message: "Group created successfully",
      group,
    });
  } catch (error) {
    console.error("Create group error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get all groups for a user
exports.getUserGroups = async (req, res) => {
  try {
    // Get current user's name/email to match against member strings
    const currentUser = await User.findById(req.userId).select("name email").lean();
    const userName = currentUser?.name || currentUser?.email || String(req.userId);
    
    // Find groups where user's name/email is in members array
    const groups = await Group.find({
      "members.user": { $in: [userName, currentUser?.email, currentUser?.name] },
    });

    // Populate members with user information for all groups
    const groupsWithPopulatedMembers = await Promise.all(
      groups.map(async (group) => {
        const groupObj = group.toObject();
        
        // Look up user information for each member string (name/email)
        const populatedMembers = await Promise.all(
          group.members.map(async (member) => {
            const memberString = String(member.user || '').trim();
            if (!memberString) {
              return { ...member.toObject(), user: null };
            }

            // Try to find user by name or email
            const user = await User.findOne({
              $or: [
                { name: { $regex: new RegExp(`^${memberString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
                { email: { $regex: new RegExp(`^${memberString.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
              ]
            }).select("_id name email").lean();

            if (user) {
              return {
                ...member.toObject(),
                user: {
                  _id: user._id,
                  name: user.name,
                  email: user.email
                }
              };
            }

            // If user not found, return member with string as fallback
            return {
              ...member.toObject(),
              user: memberString
            };
          })
        );

        groupObj.members = populatedMembers;
        return groupObj;
      })
    );

    res.status(200).json({ groups: groupsWithPopulatedMembers });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get group details
exports.getGroupDetails = async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId)
      .populate({
        path: "expenses",
        populate: {
          path: "paidBy",
          select: "name email",
        },
      })
      .populate({
        path: "settlements",
        populate: [
          { path: "from", select: "name email" },
          { path: "to", select: "name email" },
        ],
      });

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Look up user information for each member string (name/email)
    // and populate member objects with user data
    const populatedMembers = await Promise.all(
      group.members.map(async (member) => {
        const memberString = String(member.user || '').trim();
        if (!memberString) {
          return { ...member.toObject(), user: null };
        }

        // Try to find user by name or email
        const user = await User.findOne({
          $or: [
            { name: { $regex: new RegExp(`^${memberString}$`, 'i') } },
            { email: { $regex: new RegExp(`^${memberString}$`, 'i') } }
          ]
        }).select("_id name email").lean();

        if (user) {
          return {
            ...member.toObject(),
            user: {
              _id: user._id,
              name: user.name,
              email: user.email
            }
          };
        }

        // If user not found, return member with string as fallback
        return {
          ...member.toObject(),
          user: memberString
        };
      })
    );

    // Replace members with populated version
    const groupObj = group.toObject();
    groupObj.members = populatedMembers;

    res.status(200).json({ group: groupObj });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add member to group
exports.addMemberToGroup = async (req, res) => {
  try {
    const { memberName } = req.body; // Changed from memberId to memberName
    const { groupId } = req.params;

    if (!memberName) {
      return res.status(400).json({ message: "Member name is required" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Get current user's name/email to check if admin
    const currentUser = await User.findById(req.userId).select("name email").lean();
    const adminName = currentUser?.name || currentUser?.email || String(req.userId);

    // Check if user is admin (compare by name/email string)
    const admin = group.members.find(
      (m) => m.user === adminName && m.role === "admin"
    );
    if (!admin) {
      return res.status(403).json({ message: "Only admin can add members" });
    }

    // Check if member already exists
    const memberExists = group.members.some(
      (m) => m.user.toLowerCase().trim() === String(memberName).toLowerCase().trim()
    );
    if (memberExists) {
      return res.status(400).json({ message: "Member already exists in group" });
    }

    // Add member as string name
    group.members.push({ user: String(memberName).trim(), role: "member" });
    await group.save();

    res.status(200).json({
      message: "Member added successfully",
      group,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update group
exports.updateGroup = async (req, res) => {
  try {
    const { name, description, currency } = req.body;
    const { groupId } = req.params;

    const group = await Group.findByIdAndUpdate(
      groupId,
      { name, description, currency },
      { new: true }
    );

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    res.status(200).json({
      message: "Group updated successfully",
      group,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
