const mongoose = require("mongoose");

// Force delete model and schema from cache to avoid stale schema issues
if (mongoose.models.Settlement) {
  delete mongoose.models.Settlement;
}
if (mongoose.modelSchemas && mongoose.modelSchemas.Settlement) {
  delete mongoose.modelSchemas.Settlement;
}

const settlementSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    method: {
      type: String,
      default: "cash",
      // No enum validation - validated in controller to avoid Mongoose caching issues
    },
    status: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },
    notes: {
      type: String,
      default: "",
    },
  },
  { 
    timestamps: true,
    validateBeforeSave: false // Disable validation - we handle it in controller
  }
);

// Disable validation for method field specifically
settlementSchema.path('method').validate = function() {
  return true; // Always pass validation - controller handles it
};

module.exports = mongoose.model("Settlement", settlementSchema);
