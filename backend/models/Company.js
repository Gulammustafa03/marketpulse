const mongoose = require('mongoose');

const COMPANY_SIZES = ['Small', 'Medium', 'Large'];
const COMPANY_STATUSES = ['Prospect', 'Customer', 'Inactive'];
const INTENT_TIERS = ['Low', 'Medium', 'High'];

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [150, 'Company name cannot exceed 150 characters'],
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
      default: 'Jewellery',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    employeeCount: {
      type: Number,
      min: [1, 'Employee count must be at least 1'],
      default: 10,
    },
    annualRevenue: {
      type: Number,
      min: [0, 'Annual revenue cannot be negative'],
      default: 0,
    },
    companySize: {
      type: String,
      enum: COMPANY_SIZES,
      default: 'Small',
    },
    status: {
      type: String,
      enum: COMPANY_STATUSES,
      default: 'Prospect',
    },
    intentScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    intentTier: {
      type: String,
      enum: INTENT_TIERS,
      default: 'Low',
    },
    scoreBreakdown: {
      homepageVisit: { type: Number, default: 0 },
      productVisit: { type: Number, default: 0 },
      pricingVisit: { type: Number, default: 0 },
      brochureDownload: { type: Number, default: 0 },
      contactForm: { type: Number, default: 0 },
      repeatedVisit: { type: Number, default: 0 },
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

companySchema.index({ name: 'text', location: 'text', industry: 'text' });
companySchema.index({ industry: 1, companySize: 1, status: 1, isArchived: 1 });
companySchema.index({ intentScore: -1 });
companySchema.index({ annualRevenue: -1 });
companySchema.index({ assignedTo: 1 });

module.exports = {
  Company: mongoose.model('Company', companySchema),
  COMPANY_SIZES,
  COMPANY_STATUSES,
  INTENT_TIERS,
};
