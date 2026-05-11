const mongoose = require('mongoose');

const hackathonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a hackathon title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a description']
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'upcoming', 'registration', 'active', 'judging', 'completed', 'archived'],
    default: 'draft'
  },
  registrationStart: {
    type: Date,
    required: true
  },
  registrationEnd: {
    type: Date,
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  judgingStart: {
    type: Date
  },
  judgingEnd: {
    type: Date
  },
  maxParticipants: {
    type: Number,
    default: null
  },
  maxTeamSize: {
    type: Number,
    default: 4
  },
  minTeamSize: {
    type: Number,
    default: 1
  },
  judges: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  tags: [{
    type: String,
    trim: true
  }],
  prizes: [{
    position: Number,
    title: String,
    description: String,
    value: String
  }],
  rules: [{
    type: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

hackathonSchema.index({ status: 1, startDate: 1 });
hackathonSchema.index({ organizer: 1 });

module.exports = mongoose.model('Hackathon', hackathonSchema);

