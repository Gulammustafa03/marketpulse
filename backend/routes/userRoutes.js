const express = require('express');
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);

router.get('/', authorize('Admin', 'Sales Manager'), userController.listUsers);
router.post('/', authorize('Admin'), userController.createUser);
router.get('/:id', authorize('Admin'), validateObjectId('id'), userController.getUser);
router.put('/:id', authorize('Admin'), validateObjectId('id'), userController.updateUser);
router.delete('/:id', authorize('Admin'), validateObjectId('id'), userController.deleteUser);

module.exports = router;
