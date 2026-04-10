const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/service.controller');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

// GET reviews for a barbershop (public)
router.get('/barbershop/:barbershopId', ctrl.getBarbershopReviews);

// POST create review (authenticated client)
router.post('/', authenticate, [
  body('appointmentId').isUUID(),
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().isLength({ max: 500 }),
  validate
], ctrl.createReview);

module.exports = router;
