const express = require('express');
const taskController = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.use(protect);
router.use(authorize('Admin', 'Sales Manager', 'Sales Representative'));

router.get('/', taskController.listTasks);
router.post('/', taskController.createTask);
router.put('/:id', validateObjectId('id'), taskController.updateTask);
router.delete('/:id', validateObjectId('id'), taskController.deleteTask);

module.exports = router;
