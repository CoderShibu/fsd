const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        role: {
          type: String,
          enum: ["admin", "member"],
          default: "member",
        },
      },
    ],
    balances: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        totalPaid: {
          type: Number,
          default: 0,
        },
        totalShare: {
          type: Number,
          default: 0,
        },
        netBalance: {
          type: Number,
          default: 0,
        },
      },
    ],
    currency: {
      type: String,
      default: "INR",
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    expenses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Expense",
      },
    ],
    settlements: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Settlement",
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Group", groupSchema);
