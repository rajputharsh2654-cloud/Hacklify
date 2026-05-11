const express = require('express');
const { body, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const Challenge = require('../models/Challenge');
const Hackathon = require('../models/Hackathon');
const { logEvent } = require('../middleware/audit');

const router = express.Router();

// @route   GET /api/challenges
// @desc    Get all challenges (with filters)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { hackathon, category, difficulty, isActive } = req.query;
    const query = {};

    if (hackathon) {
      query.hackathon = hackathon;
    }

    if (category) {
      query.category = category;
    }

    if (difficulty) {
      query.difficulty = difficulty;
    }

    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    const challenges = await Challenge.find(query)
      .populate('hackathon', 'title')
      .sort('-createdAt');

    res.json({ success: true, challenges });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/challenges/:id
// @desc    Get challenge by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id)
      .populate('hackathon', 'title description');

    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    res.json({ success: true, challenge });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/challenges
// @desc    Create a new challenge
// @access  Private (Organizer/Admin)
router.post('/', protect, authorize('organizer', 'admin'), [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('hackathon').notEmpty().withMessage('Hackathon ID is required'),
  body('category').trim().notEmpty().withMessage('Category is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { hackathon: hackathonId } = req.body;

    // Verify hackathon exists and user is organizer
    const hackathon = await Hackathon.findById(hackathonId);
    if (!hackathon) {
      return res.status(404).json({ message: 'Hackathon not found' });
    }

    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to create challenges for this hackathon' });
    }

    const challenge = await Challenge.create(req.body);

    await logEvent(req, 'CREATE', 'challenge', challenge._id, req.body);

    const populatedChallenge = await Challenge.findById(challenge._id)
      .populate('hackathon', 'title');

    res.status(201).json({ success: true, challenge: populatedChallenge });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/challenges/:id
// @desc    Update challenge
// @access  Private (Organizer/Admin)
router.put('/:id', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    const hackathon = await Hackathon.findById(challenge.hackathon);
    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this challenge' });
    }

    const updatedChallenge = await Challenge.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('hackathon', 'title');

    await logEvent(req, 'UPDATE', 'challenge', updatedChallenge._id, req.body);

    res.json({ success: true, challenge: updatedChallenge });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/challenges/:id
// @desc    Delete challenge
// @access  Private (Organizer/Admin)
router.delete('/:id', protect, authorize('organizer', 'admin'), async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    const hackathon = await Hackathon.findById(challenge.hackathon);
    if (hackathon.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this challenge' });
    }

    await Challenge.findByIdAndDelete(req.params.id);

    await logEvent(req, 'DELETE', 'challenge', req.params.id, {});

    res.json({ success: true, message: 'Challenge deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

