const express = require('express');
const mongoose = require('mongoose');
const Team = require('../models/Team');
const Hackathon = require('../models/Hackathon');
const Submission = require('../models/Submission');
const User = require('../models/User');

const router = express.Router();

// GET /api/status
// Returns a set of health checks for the system
router.get('/', async (req, res) => {
  try {
    const mongoState = mongoose.connection.readyState; // 1 == connected

    // Try a lightweight DB ping if possible
    let dbPing = false;
    try {
      if (mongoose.connection.db && mongoose.connection.db.admin) {
        // Some drivers support ping
        // eslint-disable-next-line no-unused-vars
        const ping = await mongoose.connection.db.admin().ping();
        dbPing = true;
      }
    } catch (err) {
      dbPing = false;
    }

    // Basic counts
    const teamCount = await Team.countDocuments();
    const hackathonCount = await Hackathon.countDocuments();
    const submissionCount = await Submission.countDocuments();
    const userCount = await User.countDocuments();

    // Recent activity sample
    const recentTeams = await Team.find().sort({ createdAt: -1 }).limit(5).select('name inviteCode createdAt');

    res.json({
      success: true,
      checks: {
        mongoConnected: mongoState === 1,
        mongoState,
        dbPing,
        counts: {
          users: userCount,
          hackathons: hackathonCount,
          teams: teamCount,
          submissions: submissionCount
        }
      },
      recentTeams
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ success: false, message: 'Status check failed', error: error.message });
  }
});

module.exports = router;
