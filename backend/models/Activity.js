const mongoose = require('mongoose');

const ACTIVITY_TYPES = [
  'HOMEPAGE_VISIT',
  'PRODUCT_VISIT',
  'PRICING_VISIT',
  'BROCHURE_DOWNLOAD',
  'CONTACT_FORM',
  'REPEATED_VISIT',
];

const activitySchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company ID is required'],
    },
    eventType: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: [true, 'Event type is required'],
    },
    page: {
      type: String,
      required: [true, 'Visited page path is required'],
      trim: true,
    },
    sessionId: {
      type: String,
      required: [true, 'Session identifier is required'],
      trim: true,
    },
    dedupeKey: {
      type: String,
      trim: true,
      default: null,
    },
    pointsAwarded: {
      type: Number,
      min: 0,
      default: 0,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    occurredAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ companyId: 1, occurredAt: -1 });
activitySchema.index({ dedupeKey: 1 });
activitySchema.index({ sessionId: 1, eventType: 1 });

module.exports = {
  Activity: mongoose.model('Activity', activitySchema),
  ACTIVITY_TYPES,
};
