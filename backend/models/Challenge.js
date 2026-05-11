const mongoose = require('mongoose');

const challengeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a challenge title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a challenge description']
  },
  hackathon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hackathon',
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  maxScore: {
    type: Number,
    default: 100
  },
  criteria: [{
    criterion: String,
    description: String,
    maxPoints: Number
  }],
  resources: [{
    type: String,
    url: String,
    description: String
  }],
  attachments: [{
    filename: String,
    url: String,
    type: String
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

challengeSchema.index({ hackathon: 1, isActive: 1 });

module.exports = mongoose.model('Challenge', challengeSchema);

