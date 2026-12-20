const mongoose = require('mongoose');
const { BUG_STATUSES, BUG_SEVERITIES } = require('../utils/constants');

const bugSchema = new mongoose.Schema(
  {
    bugKey: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    linkedTask: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Bug title is required'],
      trim: true,
      minlength: [3, 'Bug title must be at least 3 characters'],
      maxlength: [150, 'Bug title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Bug description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    severity: {
      type: String,
      enum: {
        values: BUG_SEVERITIES,
        message: `Severity must be one of: ${BUG_SEVERITIES.join(', ')}`,
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: BUG_STATUSES,
        message: `Status must be one of: ${BUG_STATUSES.join(', ')}`,
      },
      default: 'Open',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reportedDate: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

bugSchema.index({ project: 1, status: 1 });
bugSchema.index({ severity: 1 });
bugSchema.index({ assignedTo: 1 });
bugSchema.index({ reportedDate: -1 });
bugSchema.index({ title: 'text', description: 'text', bugKey: 'text' });

module.exports = mongoose.model('Bug', bugSchema);
