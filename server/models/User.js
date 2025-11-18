const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { normalizeIndianPhone } = require("../utils/phone");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      default: "",
      set: (value) => {
        const normalized = normalizeIndianPhone(value);
        if (normalized === null) {
          throw new Error("Invalid Indian phone number");
        }
        return normalized || "";
      },
    },
    profilePicture: {
      type: String,
      default: "",
    },
    currency: {
      type: String,
      default: "INR",
    },
    groups: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Group",
      },
    ],
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

module.exports = mongoose.model("User", userSchema);
