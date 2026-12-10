const express = require('express');
const contactController = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);

router.get('/', contactController.listContacts);
router.post(
  '/',
  authorize('Admin', 'Sales Manager', 'Sales Representative'),
  contactController.createContact
);
router.get('/:id', validateObjectId('id'), contactController.getContact);
router.put(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager', 'Sales Representative'),
  contactController.updateContact
);
router.delete(
  '/:id',
  validateObjectId('id'),
  authorize('Admin', 'Sales Manager', 'Sales Representative'),
  contactController.deleteContact
);

module.exports = router;
