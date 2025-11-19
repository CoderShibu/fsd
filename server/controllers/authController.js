const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { normalizeIndianPhone } = require("../utils/phone");

// Register user
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    const normalizedPhone = normalizeIndianPhone(phone);
    if (normalizedPhone === null) {
      return res.status(400).json({ message: "Please provide a valid Indian phone number" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Create new user
    const user = new User({
      name,
      email,
      password,
      phone: normalizedPhone || "",
    });

    await user.save();

    // Generate JWT token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || "your-secret-key", {
      expiresIn: "7d",
    });

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login user
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || "your-secret-key", {
      expiresIn: "7d",
    });

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get current user
exports.getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate("groups");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, profilePicture, currency } = req.body;

    // Allow empty phone number, but if provided, it must be valid
    let normalizedPhone = "";
    if (phone && phone.trim() !== "") {
      normalizedPhone = normalizeIndianPhone(phone);
      if (normalizedPhone === null) {
        return res.status(400).json({ message: "Please provide a valid Indian phone number (10 digits)" });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { name, phone: normalizedPhone || "", profilePicture, currency },
      { new: true }
    );

    res.status(200).json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
