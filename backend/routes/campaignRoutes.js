const express = require('express');
const campaignController = require('../controllers/campaignController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);

router.post(
  '/preview-audience',
  authorize('Admin', 'Marketing Manager'),
  campaignController.previewAudience
);

router.get(
  '/',
  authorize('Admin', 'Marketing Manager', 'Sales Manager'),
  campaignController.listCampaigns
);

router.post(
  '/',
  authorize('Admin', 'Marketing Manager'),
  campaignController.createCampaign
);

router.get(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Marketing Manager', 'Sales Manager'),
  campaignController.getCampaign
);

router.put(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Marketing Manager'),
  campaignController.updateCampaign
);

router.post(
  '/:id/accounts',
  validateObjectId('id'),
  authorize('Admin', 'Marketing Manager'),
  campaignController.addAccounts
);

router.delete(
  '/:id/accounts/:companyId',
  validateObjectId('id'),
  validateObjectId('companyId'),
  authorize('Admin', 'Marketing Manager'),
  campaignController.removeAccount
);

router.delete(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Marketing Manager'),
  campaignController.deleteCampaign
);

module.exports = router;
