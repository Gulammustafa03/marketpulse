const express = require('express');
const companyController = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);

router.get('/', companyController.listCompanies);
router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Sales Representative'),
  companyController.createCompany
);
router.get('/:id', validateObjectId('id'), companyController.getCompany);
router.put(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager', 'Sales Representative'),
  companyController.updateCompany
);
router.patch(
  '/:id/archive',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager'),
  companyController.archiveCompany
);
router.patch(
  '/:id/restore',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager'),
  companyController.restoreCompany
);
router.post(
  '/:id/recalculate-intent',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager'),
  companyController.recalculateIntent
);
router.delete(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager'),
  companyController.deleteCompany
);

module.exports = router;
