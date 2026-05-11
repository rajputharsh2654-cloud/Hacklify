const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const Hackathon = require('../models/Hackathon');
const Team = require('../models/Team');
const Notification = require('../models/Notification');
const { logEvent } = require('../middleware/audit');

const router = express.Router();

// @route   GET /api/hackathons
// @desc    Get all hackathons (with filters)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { status, search, organizer } = req.query;
    const query = {};

    if (status) {
      // Handle comma-separated status values
      if (status.includes(',')) {
        query.status = { $in: status.split(',').map(s => s.trim()) };
      } else {
        query.status = status;
      }
    }

    if (organizer) {
      query.organizer = organizer;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const hackathons = await Hackathon.find(query)
      .populate('organizer', 'name email')
      .populate('judges', 'name email')
      .populate('participants', 'name email')
      .sort('-createdAt');

    res.json({ success: true, hackathons });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/hackathons/:id
// @desc    Get hackathon by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid hackathon ID' });
    }

    const hackathon = await Hackathon.findById(req.params.id)
      .populate('organizer', 'name email')
      .populate('judges', 'name email')
      .populate('participants', 'name email skills');

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    res.json({ success: true, hackathon });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/hackathons
// @desc    Create a new hackathon
// @access  Private (Organizer/Admin)
router.post('/', protect, authorize('organizer', 'admin'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required'),
  body('registrationStart').isISO8601().withMessage('Valid registration start date is required'),
  body('registrationEnd').isISO8601().withMessage('Valid registration end date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const hackathon = await Hackathon.create({
      ...req.body,
      organizer: req.user._id
    });

    await logEvent(req, 'CREATE', 'hackathon', hackathon._id, req.body);

    const populatedHackathon = await Hackathon.findById(hackathon._id)
      .populate('organizer', 'name email');

    res.status(201).json({ success: true, hackathon: populatedHackathon });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/hackathons/:id
// @desc    Update hackathon
// @access  Private (Organizer/Admin)
router.put('/:id', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    // Check if user is the organizer or admin
    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this hackathon' });
    }

    const updatedHackathon = await Hackathon.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).populate('organizer', 'name email');

    await logEvent(req, 'UPDATE', 'hackathon', updatedHackathon._id, req.body);

    res.json({ success: true, hackathon: updatedHackathon });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/hackathons/:id/register
// @desc    Register for hackathon
// @access  Private
router.post('/:id/register', protect, async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    // Check registration status - allow registration if status is 'registration' or 'upcoming'
    if (hackathon.status !== 'registration' && hackathon.status !== 'upcoming') {
      return res.status(400).json({ message: 'Registration is not open for this hackathon. Current status: ' + hackathon.status });
    }

    const now = new Date();
    if (now < hackathon.registrationStart) {
      return res.status(400).json({ message: `Registration starts on ${hackathon.registrationStart.toLocaleDateString()}` });
    }
    if (now > hackathon.registrationEnd) {
      return res.status(400).json({ message: `Registration ended on ${hackathon.registrationEnd.toLocaleDateString()}` });
    }

    // Check if already registered
    if (hackathon.participants.includes(req.user._id)) {
      return res.status(400).json({ message: 'Already registered for this hackathon' });
    }

    // Check max participants
    if (hackathon.maxParticipants && hackathon.participants.length >= hackathon.maxParticipants) {
      return res.status(400).json({ message: 'Hackathon is full' });
    }

    hackathon.participants.push(req.user._id);
    await hackathon.save();

    // Create notification
    await Notification.create({
      user: req.user._id,
      type: 'hackathon',
      title: 'Registration Successful',
      message: `You have successfully registered for ${hackathon.title}`,
      relatedEntity: {
        entityType: 'hackathon',
        entityId: hackathon._id
      }
    });

    await logEvent(req, 'REGISTER', 'hackathon', hackathon._id);

    res.json({ success: true, message: 'Successfully registered for hackathon' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/hackathons/:id/archive
// @desc    Archive hackathon
// @access  Private (Organizer/Admin)
router.post('/:id/archive', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const hackathon = await Hackathon.findById(req.params.id);

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to archive this hackathon' });
    }

    hackathon.status = 'archived';
    await hackathon.save();

    await logEvent(req, 'ARCHIVE', 'hackathon', hackathon._id);

    res.json({ success: true, message: 'Hackathon archived successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/hackathons/:id/judges
// @desc    Add judge to hackathon
// @access  Private (Organizer/Admin)
router.post('/:id/judges', protect, authorize('organizer', 'admin'), [
  body('judgeId').notEmpty().withMessage('Judge ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const hackathon = await Hackathon.findById(req.params.id);

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const { judgeId } = req.body;

    if (hackathon.judges.includes(judgeId)) {
      return res.status(400).json({ message: 'Judge already added' });
    }

    hackathon.judges.push(judgeId);
    await hackathon.save();

    await logEvent(req, 'ADD_JUDGE', 'hackathon', hackathon._id, { judgeId });

    res.json({ success: true, message: 'Judge added successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/hackathons/:id/judges/:judgeId
// @desc    Remove judge from hackathon
// @access  Private (Organizer/Admin)
router.delete('/:id/judges/:judgeId', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const { id, judgeId } = req.params;
    
    const hackathon = await Hackathon.findById(id);

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    hackathon.judges = hackathon.judges.filter(j => j.toString() !== judgeId);
    await hackathon.save();

    await logEvent(req, 'REMOVE_JUDGE', 'hackathon', hackathon._id, { judgeId });

    res.json({ success: true, message: 'Judge removed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/hackathons/:id/participants/:participantId
// @desc    Remove participant from hackathon
// @access  Private (Organizer/Admin)
router.delete('/:id/participants/:participantId', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const { id, participantId } = req.params;
    
    const hackathon = await Hackathon.findById(id);

    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    hackathon.participants = hackathon.participants.filter(p => p.toString() !== participantId);
    await hackathon.save();

    await logEvent(req, 'REMOVE_PARTICIPANT', 'hackathon', hackathon._id, { participantId });

    res.json({ success: true, message: 'Participant removed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

