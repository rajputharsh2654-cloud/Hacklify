const express = require('express');
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const Submission = require('../models/Submission');
const Team = require('../models/Team');
const Challenge = require('../models/Challenge');
const Hackathon = require('../models/Hackathon');
const Notification = require('../models/Notification');
const { logEvent } = require('../middleware/audit');

const router = express.Router();

// @route   GET /api/submissions
// @desc    Get all submissions (with filters)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { hackathon, challenge, team, status } = req.query;
    const query = {};

    if (hackathon) {
      query.hackathon = hackathon;
    }

    if (challenge) {
      query.challenge = challenge;
    }

    if (team) {
      query.team = team;
    }

    if (status) {
      // Support comma-separated status values (e.g. 'submitted,under-review')
      if (status.includes(',')) {
        query.status = { $in: status.split(',').map(s => s.trim()) };
      } else {
        query.status = status;
      }
    }

    // Participants can only see their own team's submissions
    if (req.user.role === 'participant') {
      const userTeams = await Team.find({
        $or: [
          { leader: req.user._id },
          { members: req.user._id }
        ]
      });
      const teamIds = userTeams.map(t => t._id);
      query.team = { $in: teamIds };
    }

    const submissions = await Submission.find(query)
      .populate('team', 'name leader members')
      .populate('challenge', 'title category')
      .populate('hackathon', 'title')
      .populate('submittedBy', 'name email')
      .sort('-createdAt');

    res.json({ success: true, submissions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/submissions/:id
// @desc    Get submission by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
      .populate('team', 'name leader members')
      .populate('challenge', 'title description category criteria')
      .populate('hackathon', 'title')
      .populate('submittedBy', 'name email');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check access: participants can only see their team's submissions
    if (req.user.role === 'participant') {
      const team = await Team.findById(submission.team._id);
      const isMember = team.leader.toString() === req.user._id.toString() || 
                       team.members.some(m => m.toString() === req.user._id.toString());
      if (!isMember) {
        return res.status(403).json({ message: 'Not authorized to view this submission' });
      }
    }

    res.json({ success: true, submission });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/submissions
// @desc    Create a new submission
// @access  Private
router.post('/', protect, [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('team').notEmpty().withMessage('Team ID is required'),
  body('challenge').notEmpty().withMessage('Challenge ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { team: teamId, challenge: challengeId } = req.body;

    // Verify team exists and user is a member
    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ message: 'Team not found' });
    }

    const isMember = team.leader.toString() === req.user._id.toString() || 
                     team.members.some(m => m.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ message: 'You must be a team member to create submissions' });
    }

    // Verify challenge exists
    const challenge = await Challenge.findById(challengeId);
    if (!challenge) {
      return res.status(404).json({ message: 'Challenge not found' });
    }

    // Check if submission already exists
    const existingSubmission = await Submission.findOne({
      team: teamId,
      challenge: challengeId
    });

    if (existingSubmission) {
      return res.status(400).json({ message: 'Submission already exists for this challenge' });
    }

    const submission = await Submission.create({
      ...req.body,
      hackathon: team.hackathon,
      submittedBy: req.user._id,
      status: 'draft'
    });

    await logEvent(req, 'CREATE', 'submission', submission._id, req.body);

    const populatedSubmission = await Submission.findById(submission._id)
      .populate('team', 'name')
      .populate('challenge', 'title')
      .populate('hackathon', 'title');

    res.status(201).json({ success: true, submission: populatedSubmission });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/submissions/:id
// @desc    Update submission
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Verify user is a team member
    const team = await Team.findById(submission.team);
    const isMember = team.leader.toString() === req.user._id.toString() || 
                     team.members.some(m => m.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ message: 'Not authorized to update this submission' });
    }

    // Don't allow updates if already judged
    if (submission.status === 'judged') {
      return res.status(400).json({ message: 'Cannot update a judged submission' });
    }

    const updatedSubmission = await Submission.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    )
    .populate('team', 'name')
    .populate('challenge', 'title');

    await logEvent(req, 'UPDATE', 'submission', updatedSubmission._id, req.body);

    res.json({ success: true, submission: updatedSubmission });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/submissions/:id/submit
// @desc    Submit submission for judging
// @access  Private
router.post('/:id/submit', protect, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Verify user is a team member
    const team = await Team.findById(submission.team);
    const isMember = team.leader.toString() === req.user._id.toString() || 
                     team.members.some(m => m.toString() === req.user._id.toString());
    if (!isMember) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Check if hackathon is in judging phase
    const hackathon = await Hackathon.findById(submission.hackathon);
    if (hackathon.status !== 'judging' && hackathon.status !== 'active') {
      return res.status(400).json({ message: 'Hackathon is not accepting submissions' });
    }

    submission.status = 'submitted';
    submission.submittedAt = new Date();
    await submission.save();

    // Notify judges
    const judges = hackathon.judges;
    for (const judgeId of judges) {
      await Notification.create({
        user: judgeId,
        type: 'submission',
        title: 'New Submission',
        message: `Team ${team.name} submitted a solution for ${submission.challenge}`,
        relatedEntity: {
          entityType: 'submission',
          entityId: submission._id
        }
      });
    }

    await logEvent(req, 'SUBMIT', 'submission', submission._id);

    res.json({ success: true, message: 'Submission submitted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

