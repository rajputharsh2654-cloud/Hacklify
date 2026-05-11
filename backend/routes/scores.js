const express = require('express');
const { body, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const Score = require('../models/Score');
const Submission = require('../models/Submission');
const Challenge = require('../models/Challenge');
const Hackathon = require('../models/Hackathon');
const Notification = require('../models/Notification');
const { logEvent } = require('../middleware/audit');

const router = express.Router();

// @route   GET /api/scores
// @desc    Get all scores (with filters)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { hackathon, submission, judge, challenge } = req.query;
    const query = {};

    if (hackathon) {
      query.hackathon = hackathon;
    }

    if (submission) {
      query.submission = submission;
    }

    if (judge) {
      query.judge = judge;
    }

    if (challenge) {
      query.challenge = challenge;
    }

    // Judges can only see their own scores
    if (req.user.role === 'judge') {
      query.judge = req.user._id;
    }

    const scores = await Score.find(query)
      .populate('submission', 'title team')
      .populate('challenge', 'title')
      .populate('judge', 'name email')
      .populate('hackathon', 'title')
      .sort('-createdAt');

    res.json({ success: true, scores });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/scores/:id
// @desc    Get score by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const score = await Score.findById(req.params.id)
      .populate('submission', 'title team')
      .populate('challenge', 'title criteria')
      .populate('judge', 'name email')
      .populate('hackathon', 'title');

    if (!score) {
      return res.status(404).json({ message: 'Score not found' });
    }

    // Judges can only see their own scores
    if (req.user.role === 'judge' && score.judge._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this score' });
    }

    res.json({ success: true, score });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/scores
// @desc    Create or update a score
// @access  Private (Judge only)
router.post('/', protect, authorize('judge'), [
  body('submission').notEmpty().withMessage('Submission ID is required'),
  body('totalScore').isFloat().withMessage('Total score must be a number'),
  body('maxScore').isFloat().withMessage('Max score must be a number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { submission: submissionId } = req.body;

    // Verify submission exists
    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Verify judge is assigned to hackathon
    const hackathon = await Hackathon.findById(submission.hackathon);
    if (!hackathon.judges.includes(req.user._id)) {
      return res.status(403).json({ message: 'You are not assigned as a judge for this hackathon' });
    }

    // Validate criteria scores if a non-empty array is provided
    if (req.body.criteriaScores && Array.isArray(req.body.criteriaScores) && req.body.criteriaScores.length > 0) {
      let criteriaTotal = 0;
      for (const cs of req.body.criteriaScores) {
        if (typeof cs.points !== 'number' || cs.points < 0) {
          return res.status(400).json({ message: `Criterion "${cs.criterion}" must have a valid score (0 or greater)` });
        }
        if (cs.maxPoints && cs.points > cs.maxPoints) {
          return res.status(400).json({ message: `Score for "${cs.criterion}" cannot exceed ${cs.maxPoints}` });
        }
        criteriaTotal += cs.points;
      }
      
      // Validate that total score matches criteria sum (with small tolerance for rounding)
      if (Math.abs(req.body.totalScore - criteriaTotal) > 0.1) {
        return res.status(400).json({ 
          message: `Total score (${req.body.totalScore}) doesn't match criteria sum (${criteriaTotal.toFixed(2)})` 
        });
      }
    }

    // Validate total score is within bounds
    if (req.body.totalScore < 0) {
      return res.status(400).json({ message: 'Total score cannot be negative' });
    }
    if (req.body.totalScore > req.body.maxScore) {
      return res.status(400).json({ message: `Total score cannot exceed max score (${req.body.maxScore})` });
    }

    // Check if score already exists
    let score = await Score.findOne({
      submission: submissionId,
      judge: req.user._id
    });

    if (score) {
      // Update existing score
      score.criteriaScores = req.body.criteriaScores || score.criteriaScores;
      score.totalScore = req.body.totalScore;
      score.maxScore = req.body.maxScore;
      score.comments = req.body.comments;
      score.evidence = req.body.evidence || score.evidence;
      score.updatedAt = Date.now();
      await score.save();
    } else {
      // Create new score
      const challenge = await Challenge.findById(submission.challenge);
      score = await Score.create({
        ...req.body,
        challenge: submission.challenge,
        hackathon: submission.hackathon,
        judge: req.user._id,
        maxScore: req.body.maxScore || challenge.maxScore
      });
    }

    await logEvent(req, score.isNew ? 'CREATE' : 'UPDATE', 'score', score._id, req.body);

    const populatedScore = await Score.findById(score._id)
      .populate('submission', 'title team')
      .populate('challenge', 'title')
      .populate('judge', 'name email');

    res.json({ success: true, score: populatedScore });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/scores/submission/:submissionId/summary
// @desc    Get score summary for a submission (aggregated from all judges)
// @access  Private
router.get('/submission/:submissionId/summary', protect, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const scores = await Score.find({ submission: req.params.submissionId })
      .populate('judge', 'name email');

    if (scores.length === 0) {
      return res.json({ 
        success: true, 
        summary: {
          totalJudges: 0,
          averageScore: 0,
          scores: []
        }
      });
    }

    const totalScore = scores.reduce((sum, s) => sum + s.totalScore, 0);
    const averageScore = totalScore / scores.length;
    const maxScore = scores[0].maxScore;

    res.json({
      success: true,
      summary: {
        totalJudges: scores.length,
        averageScore: averageScore.toFixed(2),
        maxScore,
        scores: scores.map(s => ({
          judge: s.judge,
          totalScore: s.totalScore,
          maxScore: s.maxScore,
          comments: s.comments,
          createdAt: s.createdAt
        }))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/scores/:id/finalize
// @desc    Finalize a score (mark as final)
// @access  Private (Judge only)
router.post('/:id/finalize', protect, authorize('judge'), async (req, res) => {
  try {
    const score = await Score.findById(req.params.id);
    if (!score) {
      return res.status(404).json({ message: 'Score not found' });
    }

    if (score.judge.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to finalize this score' });
    }

    score.isFinal = true;
    await score.save();

    // Update submission status if all judges have scored
    const submission = await Submission.findById(score.submission);
    const hackathon = await Hackathon.findById(submission.hackathon);
    const allScores = await Score.find({ submission: submission._id });
    
    if (allScores.length === hackathon.judges.length && allScores.every(s => s.isFinal)) {
      submission.status = 'judged';
      await submission.save();

      // Notify team
      const Team = require('../models/Team');
      const team = await Team.findById(submission.team);
      const teamMembers = [team.leader, ...team.members];
      
      for (const memberId of teamMembers) {
        await Notification.create({
          user: memberId,
          type: 'score',
          title: 'Submission Judged',
          message: `Your submission "${submission.title}" has been judged by all judges`,
          relatedEntity: {
            entityType: 'submission',
            entityId: submission._id
          }
        });
      }
    }

    await logEvent(req, 'FINALIZE', 'score', score._id);

    res.json({ success: true, message: 'Score finalized successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

