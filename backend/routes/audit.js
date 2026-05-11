const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const AuditEvent = require('../models/AuditEvent');

const router = express.Router();

// @route   GET /api/audit
// @desc    Get audit events (with filters)
// @access  Private (Admin/Organizer only)
router.get('/', protect, authorize('admin', 'organizer'), async (req, res) => {
  try {
    const { user, entityType, entityId, action, startDate, endDate, limit = 100 } = req.query;
    const query = {};

    if (user) {
      query.user = user;
    }

    if (entityType) {
      query.entityType = entityType;
    }

    if (entityId) {
      query.entityId = entityId;
    }

    if (action) {
      query.action = { $regex: action, $options: 'i' };
    }

    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const events = await AuditEvent.find(query)
      .populate('user', 'name email role')
      .sort('-timestamp')
      .limit(parseInt(limit));

    res.json({ success: true, events });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/audit/:entityType/:entityId
// @desc    Get audit events for a specific entity
// @access  Private (Admin/Organizer only)
router.get('/:entityType/:entityId', protect, authorize('admin', 'organizer'), async (req, res) => {
  try {
    const { entityType, entityId } = req.params;

    const events = await AuditEvent.find({
      entityType,
      entityId
    })
      .populate('user', 'name email role')
      .sort('-timestamp');

    res.json({ success: true, events });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

