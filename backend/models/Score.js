const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  submission: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Submission',
    required: true
  },
  challenge: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Challenge',
    required: true
  },
  hackathon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hackathon',
    required: true
  },
  judge: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  criteriaScores: [{
    criterion: String,
    points: Number,
    maxPoints: Number,
    comments: String
  }],
  totalScore: {
    type: Number,
    required: true,
    min: 0
  },
  maxScore: {
    type: Number,
    required: true
  },
  comments: {
    type: String,
    maxlength: 1000
  },
  evidence: [{
    type: String,
    description: String
  }],
  isFinal: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

scoreSchema.index({ submission: 1, judge: 1 }, { unique: true });
scoreSchema.index({ hackathon: 1, judge: 1 });

module.exports = mongoose.model('Score', scoreSchema);

