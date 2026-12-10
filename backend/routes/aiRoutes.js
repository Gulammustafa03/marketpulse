const express = require('express');
const aiController = require('../controllers/aiController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);

router.post(
  '/account-summary/:companyId',
  validateObjectId('companyId'),
  aiController.getAccountSummary
);
router.post('/sales-assistant', aiController.salesAssistant);
router.post('/natural-search', aiController.naturalSearch);
router.post(
  '/campaign-generator',
  authorize('Admin', 'Marketing Manager'),
  aiController.generateCampaignCopy
);

module.exports = router;
