const mongoose = require('mongoose');

const ENGAGEMENT_STATUSES = ['Targeted', 'Engaged', 'Enquired', 'Converted'];

const campaignAccountSchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: [true, 'Campaign ID is required'],
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company ID is required'],
    },
    enquiriesCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    convertedLeadsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    engagementStatus: {
      type: String,
      enum: ENGAGEMENT_STATUSES,
      default: 'Targeted',
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

campaignAccountSchema.index({ campaignId: 1, companyId: 1 }, { unique: true });

module.exports = {
  CampaignAccount: mongoose.model('CampaignAccount', campaignAccountSchema),
  ENGAGEMENT_STATUSES,
};
