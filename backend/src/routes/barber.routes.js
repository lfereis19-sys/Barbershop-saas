const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/barber.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

// Public
router.get('/barbershop/:barbershopId', ctrl.listByBarbershop);

// Barber protected
router.get('/profile', authenticate, authorize('barber','barbershop_owner','admin_master'), ctrl.getBarberProfile);
router.put('/profile', authenticate, authorize('barber'), ctrl.updateBarberProfile);
router.get('/working-hours', authenticate, authorize('barber'), ctrl.getWorkingHours);
router.put('/working-hours', authenticate, authorize('barber'), [body('hours').isArray(), validate], ctrl.updateWorkingHours);
router.post('/blocked-times', authenticate, authorize('barber'), [
  body('startDatetime').isISO8601(),
  body('endDatetime').isISO8601(),
  validate
], ctrl.addBlockedTime);
router.get('/services', authenticate, authorize('barber'), ctrl.getServices);

module.exports = router;
