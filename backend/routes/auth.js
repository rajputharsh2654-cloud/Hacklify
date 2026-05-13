const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const { protect, authorize } = require("../middleware/auth");
const { logEvent } = require("../middleware/audit");

const router = express.Router();

// Generate JWT Token
const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in environment variables");
  }

  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),

    body("email")
      .isEmail()
      .withMessage("Please provide a valid email"),

    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),

    body("role")
      .optional()
      .custom((value) => {
        if (
          value &&
          !["participant", "judge", "organizer", "admin"].includes(value)
        ) {
          throw new Error(
            "Invalid role. Must be one of: participant, judge, organizer, admin"
          );
        }
        return true;
      }),
  ],

  async (req, res) => {
    try {
      // Validation
      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        });
      }

      const { name, email, password, role, skills } = req.body;

      // Check existing user
      const userExists = await User.findOne({ email });

      if (userExists) {
        return res.status(400).json({
          success: false,
          message: "User already exists",
        });
      }

      // Normalize role
      const validRoles = [
        "participant",
        "judge",
        "organizer",
        "admin",
      ];

      const normalizedRole =
        role && validRoles.includes(role.toLowerCase())
          ? role.toLowerCase()
          : "participant";

      // Create user
      const user = await User.create({
        name,
        email,
        password,
        role: normalizedRole,
        skills: skills || [],
      });

      // Generate token
      const token = generateToken(user._id);

      res.status(201).json({
        success: true,
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          skills: user.skills,
        },
      });

    } catch (error) {

      console.error("REGISTER ERROR:", error);

      res.status(500).json({
        success: false,
        message: error.message,
        stack:
          process.env.NODE_ENV === "development"
            ? error.stack
            : undefined,
      });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post(
  "/login",
  [
    body("email")
      .isEmail()
      .withMessage("Please provide a valid email"),

    body("password")
      .notEmpty()
      .withMessage("Password is required"),
  ],

  async (req, res) => {
    try {

      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          errors: errors.array(),
        });
      }

      const { email, password } = req.body;

      // Find user with password
      const user = await User.findOne({ email }).select("+password");

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      // Compare password
      const isMatch = await user.comparePassword(password);

      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        });
      }

      // Check active
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message: "Account is inactive",
        });
      }

      // Generate token
      const token = generateToken(user._id);

      res.json({
        success: true,
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          skills: user.skills,
        },
      });

    } catch (error) {

      console.error("LOGIN ERROR:", error);

      res.status(500).json({
        success: false,
        message: error.message,
        stack:
          process.env.NODE_ENV === "development"
            ? error.stack
            : undefined,
      });
    }
  }
);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get("/me", protect, async (req, res) => {

  try {

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        skills: user.skills,
        bio: user.bio,
        avatar: user.avatar,
      },
    });

  } catch (error) {

    console.error("ME ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// @route   GET /api/auth/users
// @desc    Get list of users
// @access  Private
router.get(
  "/users",
  protect,
  authorize("organizer", "admin"),

  async (req, res) => {

    try {

      const users = await User.find()
        .select("_id name email role");

      res.json({
        success: true,
        users,
      });

    } catch (error) {

      console.error("USERS ERROR:", error);

      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

// @route   POST /api/auth/check-email
router.post("/check-email", async (req, res) => {

  try {

    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.json({
        success: false,
        message: "Email not found",
      });
    }

    return res.json({
      success: true,
      message: "Email found",
    });

  } catch (error) {

    console.error("CHECK EMAIL ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// @route   POST /api/auth/update-password
router.post("/update-password", async (req, res) => {

  try {

    const { email, newPassword } = req.body;

    const hashed = await bcrypt.hash(newPassword, 10);

    await User.findOneAndUpdate(
      { email },
      { password: hashed }
    );

    res.json({
      success: true,
      message: "Password updated",
    });

  } catch (error) {

    console.error("UPDATE PASSWORD ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = router;