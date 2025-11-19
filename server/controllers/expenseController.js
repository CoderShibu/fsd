const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Group = require("../models/Group");
const User = require("../models/User");

// Add expense
exports.addExpense = async (req, res) => {
  try {
    const { groupId, description, amount, category, splits, paidBy } = req.body;

    // Validation
    if (!groupId || !description || !amount) {
      return res.status(400).json({ message: "Missing required fields: groupId, description, amount" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    let payerId = paidBy || req.userId;
    
    // Handle case where paidBy might be a name/email string instead of ObjectId
    // Check if payerId is a valid ObjectId, if not, try to find user by name/email
    if (payerId && !mongoose.Types.ObjectId.isValid(payerId)) {
      // payerId is likely a name or email string, look up the user
      const user = await User.findOne({
        $or: [
          { name: { $regex: new RegExp(`^${String(payerId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
          { email: { $regex: new RegExp(`^${String(payerId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
        ]
      }).select("_id name email").lean();
      
      if (user && user._id) {
        payerId = user._id;
      } else {
        return res.status(400).json({ message: `User not found: ${payerId}. Please select a valid group member.` });
      }
    }
    
    // Ensure payerId is a valid ObjectId before proceeding
    if (!mongoose.Types.ObjectId.isValid(payerId)) {
      return res.status(400).json({ message: `Invalid payer ID: ${payerId}. Must be a valid user ID.` });
    }
    
    // Get payer's name/email to match against member strings
    const payer = await User.findById(payerId).select("name email").lean();
    if (!payer) {
      return res.status(400).json({ message: "Payer user not found" });
    }
    
    const payerName = payer.name || payer.email || String(payerId);
    
    // Check if payer is in group (members are stored as strings now)
    const payerInGroup = group.members.some((member) => {
      const memberName = String(member.user || '').toLowerCase().trim();
      const payerNameLower = payerName.toLowerCase().trim();
      return memberName === payerNameLower || 
             memberName === payer.email?.toLowerCase().trim() ||
             memberName === payer.name?.toLowerCase().trim() ||
             String(payerId) === String(member.user?._id || member.user?.id || '');
    });
    
    if (!payerInGroup) {
      return res.status(403).json({ message: "Selected payer is not part of this group" });
    }

    if (!splits || !Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({ message: "Splits array is required and must not be empty" });
    }

    // Process splits and convert any name/email strings to ObjectIds
    const processedSplits = await Promise.all(
      splits.map(async (split) => {
        let userId = split.userId;
        
        // If userId is not a valid ObjectId, try to find user by name/email
        if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
          const user = await User.findOne({
            $or: [
              { name: { $regex: new RegExp(`^${userId}$`, 'i') } },
              { email: { $regex: new RegExp(`^${userId}$`, 'i') } }
            ]
          }).select("_id").lean();
          
          if (user) {
            userId = user._id;
          } else {
            throw new Error(`User not found for split: ${userId}`);
          }
        }
        
        return {
          userId: userId,
          amount: split.amount,
        };
      })
    );

    const expense = new Expense({
      groupId,
      description,
      amount,
      paidBy: payerId,
      category,
      splits: processedSplits,
    });

    await expense.save();

    // Add expense to group
    await Group.findByIdAndUpdate(groupId, {
      $push: { expenses: expense._id },
      $inc: { totalAmount: amount },
    });

    res.status(201).json({
      message: "Expense added successfully",
      expense,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get group expenses
exports.getGroupExpenses = async (req, res) => {
  try {
    const { groupId } = req.params;

    const expenses = await Expense.find({ groupId }).populate("paidBy", "name email").populate("splits.userId", "name email");

    res.status(200).json({ expenses });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update expense
exports.updateExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;
    const { description, amount, category } = req.body;

    const expense = await Expense.findByIdAndUpdate(
      expenseId,
      { description, amount, category },
      { new: true }
    );

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    res.status(200).json({
      message: "Expense updated successfully",
      expense,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete expense
exports.deleteExpense = async (req, res) => {
  try {
    const { expenseId } = req.params;

    const expense = await Expense.findByIdAndDelete(expenseId);

    if (!expense) {
      return res.status(404).json({ message: "Expense not found" });
    }

    await Group.findByIdAndUpdate(expense.groupId, {
      $pull: { expenses: expenseId },
      $inc: { totalAmount: -expense.amount },
    });

    res.status(200).json({
      message: "Expense deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Calculate group debts
exports.calculateDebts = async (req, res) => {
  try {
    const { groupId } = req.params;

    const expenses = await Expense.find({ groupId }).populate("paidBy", "name email _id").populate("splits.userId", "name email _id");

    const debts = {};

    expenses.forEach((expense) => {
      if (expense.splits && Array.isArray(expense.splits) && expense.paidBy && expense.paidBy._id) {
        expense.splits.forEach((split) => {
          if (split.userId && split.userId._id && split.amount) {
            // Skip self-debts (person owes to themselves)
            if (String(split.userId._id) === String(expense.paidBy._id)) {
              return;
            }
            
            const key = `${split.userId._id}-${expense.paidBy._id}`;
            if (!debts[key]) {
              debts[key] = {
                from: split.userId,
                to: expense.paidBy,
                amount: 0,
              };
            }
            debts[key].amount += split.amount;
          }
        });
      }
    });

    // Filter out self-debts and debts with zero or negative amounts
    const debtList = Object.values(debts).filter((debt) => {
      // Skip if from and to are the same (self-debt)
      if (debt.from && debt.to && String(debt.from._id || debt.from.id) === String(debt.to._id || debt.to.id)) {
        return false;
      }
      return debt.amount > 0;
    });

    res.status(200).json({ debts: debtList });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
