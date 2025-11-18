const Expense = require("../models/Expense");
const Group = require("../models/Group");
const mongoose = require("mongoose");
const { calculateSettlements } = require("../utils/settlementAlgorithm");

// Helper: Round to 2 decimal places for currency
const roundToTwo = (num) => Math.round(num * 100) / 100;

// Validate split details
const validateSplitDetails = (splitType, amount, participants, splitDetails) => {
  switch (splitType) {
    case "equal":
      if (participants.length === 0) {
        throw new Error("At least one participant required for equal split");
      }
      break;

    case "exact":
      if (!splitDetails || !splitDetails.amounts) {
        throw new Error("Exact split requires amounts in splitDetails");
      }
      const totalExact = Object.values(splitDetails.amounts).reduce((sum, amt) => sum + (amt || 0), 0);
      if (Math.abs(totalExact - amount) > 0.01) {
        throw new Error(`Exact amounts must sum to ${amount}, got ${totalExact}`);
      }
      break;

    case "percentage":
      if (!splitDetails || !splitDetails.percentages) {
        throw new Error("Percentage split requires percentages in splitDetails");
      }
      const totalPercentage = Object.values(splitDetails.percentages).reduce((sum, p) => sum + (p || 0), 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        throw new Error(`Percentages must sum to 100%, got ${totalPercentage}`);
      }
      break;

    case "itemized":
      if (!splitDetails || !splitDetails.items || splitDetails.items.length === 0) {
        throw new Error("Itemized split requires items in splitDetails");
      }
      const totalItemized = splitDetails.items.reduce((sum, item) => sum + (item.amount || 0), 0);
      if (Math.abs(totalItemized - amount) > 0.01) {
        throw new Error(`Item amounts must sum to ${amount}, got ${totalItemized}`);
      }
      break;

    default:
      throw new Error("Invalid split type");
  }
};

// Calculate shares based on split type
const calculateShares = (amount, splitType, participants, splitDetails) => {
  validateSplitDetails(splitType, amount, participants, splitDetails);

  const shares = {};

  switch (splitType) {
    case "equal":
      const equalShare = roundToTwo(amount / participants.length);
      participants.forEach((userId) => {
        shares[userId] = equalShare;
      });
      break;

    case "exact":
      participants.forEach((userId) => {
        shares[userId] = roundToTwo(splitDetails.amounts[userId] || 0);
      });
      break;

    case "percentage":
      participants.forEach((userId) => {
        const percentage = splitDetails.percentages[userId] || 0;
        shares[userId] = roundToTwo((amount * percentage) / 100);
      });
      break;

    case "itemized":
      participants.forEach((userId) => {
        shares[userId] = 0;
      });
      splitDetails.items.forEach((item) => {
        const itemShare = roundToTwo(item.amount / item.assignedTo.length);
        item.assignedTo.forEach((userId) => {
          shares[userId] = roundToTwo((shares[userId] || 0) + itemShare);
        });
      });
      break;

    default:
      throw new Error("Invalid split type");
  }

  return shares;
};

// Add expense with splitting logic and transaction support
exports.addExpense = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { groupId, description, amount, category, paidBy, participants, splitType = "equal", splitDetails } = req.body;

    // Validate amount
    if (!amount || amount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    const group = await Group.findById(groupId).session(session);
    if (!group) {
      throw new Error("Group not found");
    }

    const payerId = paidBy || req.userId;
    const payerInGroup = group.members.some((member) => member.user?.toString() === payerId.toString());
    if (!payerInGroup) {
      throw new Error("Selected payer is not part of this group");
    }

    if (!participants || participants.length === 0) {
      throw new Error("At least one participant is required");
    }

    // Validate all participants are group members
    const groupMemberIds = group.members.map((m) => m.user.toString());
    const invalidParticipants = participants.filter((p) => !groupMemberIds.includes(p.toString()));
    if (invalidParticipants.length > 0) {
      throw new Error("Some participants are not members of this group");
    }

    // Calculate shares based on split type
    const shares = calculateShares(roundToTwo(amount), splitType, participants, splitDetails);

    // Validate shares sum to amount (with tolerance for floating point)
    const totalShares = Object.values(shares).reduce((sum, share) => sum + share, 0);
    if (Math.abs(totalShares - amount) > 0.01) {
      throw new Error(`Shares must sum to total amount. Got ${totalShares}, expected ${amount}`);
    }

    // Create expense with participants
    const expenseParticipants = participants.map((userId) => ({
      userId,
      share: shares[userId],
      paid: 0,
    }));

    const expenseData = {
      groupId,
      description,
      amount: roundToTwo(amount),
      paidBy: payerId,
      category,
      splitType,
      participants: expenseParticipants,
      splitDetails,
      splits: expenseParticipants.map((p) => ({
        userId: p.userId,
        amount: p.share,
      })),
    };

    // Create expense within transaction
    const expense = await Expense.create([expenseData], { session });

    // Update group balances
    let groupBalances = group.balances || [];

    // Ensure payer has a balance entry
    let payerBalance = groupBalances.find((b) => b.userId.toString() === payerId.toString());
    if (!payerBalance) {
      payerBalance = { userId: payerId, totalPaid: 0, totalShare: 0, netBalance: 0 };
      groupBalances.push(payerBalance);
    }
    payerBalance.totalPaid = roundToTwo(payerBalance.totalPaid + amount);
    payerBalance.netBalance = roundToTwo(payerBalance.totalPaid - payerBalance.totalShare);

    // Update participant balances
    participants.forEach((userId) => {
      let balance = groupBalances.find((b) => b.userId.toString() === userId.toString());
      if (!balance) {
        balance = { userId, totalPaid: 0, totalShare: 0, netBalance: 0 };
        groupBalances.push(balance);
      }
      balance.totalShare = roundToTwo(balance.totalShare + shares[userId]);
      balance.netBalance = roundToTwo(balance.totalPaid - balance.totalShare);
    });

    // Update group within transaction
    await Group.findByIdAndUpdate(
      groupId,
      {
        $push: { expenses: expense[0]._id },
        $inc: { totalAmount: amount },
        $set: { balances: groupBalances },
      },
      { session, new: true }
    );

    // Commit transaction
    await session.commitTransaction();

    // Populate and return expense
    const populatedExpense = await expense[0].populate("paidBy", "name email").populate("participants.userId", "name email");

    res.status(201).json({
      message: "Expense added successfully",
      expense: populatedExpense,
    });
  } catch (error) {
    await session.abortTransaction();
    res.status(400).json({ message: error.message });
  } finally {
    session.endSession();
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

    if (expense) {
      await Group.findByIdAndUpdate(expense.groupId, {
        $pull: { expenses: expenseId },
        $inc: { totalAmount: -expense.amount },
      });
    }

    res.status(200).json({
      message: "Expense deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get group balance
exports.getGroupBalance = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId).populate("balances.userId", "name email");

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const balances = group.balances || [];
    const sortedBalances = balances.sort((a, b) => b.netBalance - a.netBalance);

    res.status(200).json({ balances: sortedBalances });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Calculate settlements for a group
exports.calculateSettlementsForGroup = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId).populate("balances.userId", "name email");

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const balances = (group.balances || []).map((b) => ({
      ...b.toObject(),
      netBalance: b.netBalance,
    }));

    const settlements = calculateSettlements(balances);
    const populatedSettlements = settlements.map((s) => ({
      from: balances.find((b) => b.userId._id.toString() === s.from.toString())?.userId,
      to: balances.find((b) => b.userId._id.toString() === s.to.toString())?.userId,
      amount: s.amount,
    }));

    res.status(200).json({ settlements: populatedSettlements });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Calculate group debts (legacy)
exports.calculateDebts = async (req, res) => {
  try {
    const { groupId } = req.params;

    const expenses = await Expense.find({ groupId }).populate("paidBy", "name email _id").populate("splits.userId", "name email _id");

    const debts = {};

    expenses.forEach((expense) => {
      expense.splits.forEach((split) => {
        const key = `${split.userId._id}-${expense.paidBy._id}`;
        if (!debts[key]) {
          debts[key] = {
            from: split.userId,
            to: expense.paidBy,
            amount: 0,
          };
        }
        debts[key].amount += split.amount;
      });
    });

    const debtList = Object.values(debts).filter((debt) => debt.amount > 0);

    res.status(200).json({ debts: debtList });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
