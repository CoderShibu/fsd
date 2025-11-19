const mongoose = require("mongoose");

// Force delete model and schema from cache to avoid stale schema issues
if (mongoose.models.Group) {
  delete mongoose.models.Group;
}
if (mongoose.modelSchemas && mongoose.modelSchemas.Group) {
  delete mongoose.modelSchemas.Group;
}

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
          type: String, // Store as string (name or email) instead of ObjectId
        },
        role: {
          type: String,
          enum: ["admin", "member"],
          default: "member",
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
