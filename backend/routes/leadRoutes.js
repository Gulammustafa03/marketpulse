const express = require('express');
const leadController = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);
router.use(authorize('Admin', 'Sales Manager', 'Sales Representative'));

router.get('/', leadController.listLeads);
router.post('/', leadController.createLead);
router.get('/:id', validateObjectId('id'), leadController.getLead);
router.put('/:id', validateObjectId('id'), leadController.updateLead);
router.post('/:id/notes', validateObjectId('id'), leadController.addLeadNote);
router.delete(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager'),
  leadController.deleteLead
);

module.exports = router;
