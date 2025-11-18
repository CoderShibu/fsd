const Group = require("../models/Group");
const User = require("../models/User");
const Expense = require("../models/Expense");

// Create a new group
exports.createGroup = async (req, res) => {
  try {
    const { name, description, members, currency } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Group name is required" });
    }

    // Parse members - can be array of IDs, or array of names/emails, or comma-separated string
    let memberIds = [];
    
    if (members) {
      // Handle array of member identifiers (IDs, names, or emails)
      if (Array.isArray(members)) {
        for (const member of members) {
          // Check if it's already a MongoDB ObjectId
          if (member.match && member.match(/^[0-9a-fA-F]{24}$/)) {
            // It's an ObjectId
            const user = await User.findById(member);
            if (user && !memberIds.find(id => id.toString() === user._id.toString())) {
              memberIds.push(user._id);
            }
          } else {
            // It's a name or email - find user
            const user = await User.findOne({
              $or: [
                { email: member.toLowerCase().trim() },
                { name: { $regex: new RegExp(`^${member.trim()}$`, 'i') } }
              ]
            });
            if (user && !memberIds.find(id => id.toString() === user._id.toString())) {
              memberIds.push(user._id);
            }
          }
        }
      } else if (typeof members === 'string') {
        // Handle comma-separated string
        const memberList = members.split(',').map(m => m.trim()).filter(m => m.length > 0);
        for (const member of memberList) {
          // Check if it's already a MongoDB ObjectId
          if (member.match && member.match(/^[0-9a-fA-F]{24}$/)) {
            const user = await User.findById(member);
            if (user && !memberIds.find(id => id.toString() === user._id.toString())) {
              memberIds.push(user._id);
            }
          } else {
            // It's a name or email - find user
            const user = await User.findOne({
              $or: [
                { email: member.toLowerCase().trim() },
                { name: { $regex: new RegExp(`^${member.trim()}$`, 'i') } }
              ]
            });
            if (user && !memberIds.find(id => id.toString() === user._id.toString())) {
              memberIds.push(user._id);
            }
          }
        }
      }
    }

    // Remove current user from members list if they're included (they're already admin)
    memberIds = memberIds.filter(id => id.toString() !== req.userId.toString());

    const group = new Group({
      name,
      description: description || "",
      currency: currency || "INR",
      members: [
        {
          user: req.userId,
          role: "admin",
        },
        ...memberIds.map((memberId) => ({
          user: memberId,
          role: "member",
        })),
      ],
    });

    await group.save();

    // Add group to current user
    await User.findByIdAndUpdate(req.userId, {
      $push: { groups: group._id },
    });

    // Add group to all members
    for (const memberId of memberIds) {
      await User.findByIdAndUpdate(memberId, {
        $push: { groups: group._id },
      });
    }

    // Populate members before returning
    const populatedGroup = await Group.findById(group._id)
      .populate("members.user", "name email phone");

    res.status(201).json({
      message: "Group created successfully",
      group: populatedGroup,
    });
  } catch (error) {
    console.error("Create group error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get all groups for a user
exports.getUserGroups = async (req, res) => {
  try {
    const groups = await Group.find({
      "members.user": req.userId,
    }).populate("members.user", "name email phone");

    res.status(200).json({ groups });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get group details
exports.getGroupDetails = async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId)
      .populate("members.user", "name email phone")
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

    res.status(200).json({ group });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add member to group
exports.addMemberToGroup = async (req, res) => {
  try {
    const { memberId } = req.body;
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Check if user is admin
    const admin = group.members.find(
      (m) => m.user.toString() === req.userId && m.role === "admin"
    );
    if (!admin) {
      return res.status(403).json({ message: "Only admin can add members" });
    }

    // Add member
    group.members.push({ user: memberId, role: "member" });
    await group.save();

    // Add group to user
    await User.findByIdAndUpdate(memberId, {
      $push: { groups: groupId },
    });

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
