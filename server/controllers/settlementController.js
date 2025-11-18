const mongoose = require("mongoose");
const Settlement = require("../models/Settlement");
const Group = require("../models/Group");
const User = require("../models/User");

// Create settlement
exports.createSettlement = async (req, res) => {
  try {
    const { groupId, from, to, amount, method, notes } = req.body;

    // Log incoming request for debugging
    console.log("Received settlement request:", { groupId, from, to, amount, method, notes });

    // Validation
    if (!groupId || !from || !to || !amount) {
      return res.status(400).json({ message: "Missing required fields: groupId, from, to, amount" });
    }

    if (typeof amount !== 'number' && typeof amount !== 'string') {
      return res.status(400).json({ message: "Amount must be a number" });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ message: "Amount must be a positive number" });
    }

    // Validate payment method - normalize to lowercase
    const validMethods = ["cash", "card", "upi", "venmo", "paypal", "bank_transfer", "other"];
    const paymentMethod = String(method || "cash").toLowerCase().trim();
    
    console.log("Payment method received:", method, "-> normalized:", paymentMethod);
    
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({ 
        message: `Invalid payment method: "${method}". Valid methods are: ${validMethods.join(", ")}` 
      });
    }

    // Get MongoDB connection and use native driver to completely bypass Mongoose
    const db = mongoose.connection.db;
    const settlementsCollection = db.collection('settlements');
    
    const settlementData = {
      groupId: new mongoose.Types.ObjectId(groupId),
      from: new mongoose.Types.ObjectId(from),
      to: new mongoose.Types.ObjectId(to),
      amount: numAmount,
      method: paymentMethod,
      notes: notes || "",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    console.log("Inserting settlement data (native MongoDB):", settlementData);

    // Insert using native MongoDB driver - completely bypasses Mongoose
    const result = await settlementsCollection.insertOne(settlementData);
    
    console.log("Settlement inserted successfully:", result.insertedId);
    
    // Verify the method was saved correctly
    const insertedSettlement = await settlementsCollection.findOne({ _id: result.insertedId });
    console.log("Verified settlement in database - method:", insertedSettlement?.method);

    // Fetch user details for population (using native queries)
    const fromUser = await User.findById(from).select("name email").lean();
    const toUser = await User.findById(to).select("name email").lean();

    // Build settlement response manually
    const settlement = {
      _id: result.insertedId,
      ...settlementData,
      from: fromUser,
      to: toUser,
    };

    // Add settlement to group
    await Group.findByIdAndUpdate(groupId, {
      $push: { settlements: result.insertedId },
    });

    console.log("Settlement created successfully");

    res.status(201).json({
      message: "Settlement recorded successfully",
      settlement,
    });
  } catch (error) {
    console.error("Settlement creation error:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ 
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Get group settlements
exports.getGroupSettlements = async (req, res) => {
  try {
    const { groupId } = req.params;

    // Use native MongoDB query to ensure all fields including method are returned
    const db = mongoose.connection.db;
    const settlementsCollection = db.collection('settlements');
    
    // Find settlements using native driver
    const settlementsDocs = await settlementsCollection.find({ 
      groupId: new mongoose.Types.ObjectId(groupId) 
    }).toArray();
    
    // Populate user details manually
    const settlements = await Promise.all(settlementsDocs.map(async (doc) => {
      const fromUser = await User.findById(doc.from).select("name email").lean();
      const toUser = await User.findById(doc.to).select("name email").lean();
      
      return {
        ...doc,
        from: fromUser,
        to: toUser,
        _id: doc._id,
        id: doc._id.toString()
      };
    }));

    console.log("Retrieved settlements with methods:", settlements.map(s => ({ id: s._id, method: s.method })));

    res.status(200).json({ settlements });
  } catch (error) {
    console.error("Error getting settlements:", error);
    res.status(500).json({ message: error.message });
  }
};

// Mark settlement as completed
exports.completeSettlement = async (req, res) => {
  try {
    const { settlementId } = req.params;

    const settlement = await Settlement.findByIdAndUpdate(
      settlementId,
      { status: "completed" },
      { new: true }
    );

    if (!settlement) {
      return res.status(404).json({ message: "Settlement not found" });
    }

    res.status(200).json({
      message: "Settlement marked as completed",
      settlement,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
