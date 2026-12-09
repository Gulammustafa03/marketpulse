const mongoose = require('mongoose');

const CAMPAIGN_STATUSES = ['Draft', 'Active', 'Completed'];

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
      maxlength: [160, 'Campaign name cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    targetIndustry: {
      type: String,
      trim: true,
      default: 'Jewellery',
    },
    targetLocation: {
      type: String,
      trim: true,
      default: '',
    },
    targetCompanySizes: {
      type: [String],
      enum: ['Small', 'Medium', 'Large'],
      default: [],
    },
    minIntentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: 'Draft',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Campaign creator is required'],
    },
  },
  {
    timestamps: true,
  }
);

campaignSchema.index({ status: 1, createdBy: 1 });
campaignSchema.index({ targetIndustry: 1 });

module.exports = {
  Campaign: mongoose.model('Campaign', campaignSchema),
  CAMPAIGN_STATUSES,
};
