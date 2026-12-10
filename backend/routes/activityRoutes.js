const express = require('express');
const activityController = require('../controllers/activityController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Public demonstration website telemetry & brochure endpoints
router.get('/demo-companies', activityController.getDemoCompanies);
router.get('/brochure', activityController.downloadBrochure);
router.post('/', activityController.recordActivity);

// Protected MarketPulse activity timeline endpoint
router.get('/', protect, activityController.listActivities);

module.exports = router;
