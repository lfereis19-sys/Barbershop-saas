const router = require('express').Router();
const controller = require('../controllers/service.controller');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, controller.getNotifications);
router.patch('/read-all', authenticate, controller.markNotificationsRead);

module.exports = router;
