const router = require('express').Router();
const { body, query } = require('express-validator');
const ctrl = require('../controllers/appointment.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

// GET /api/appointments/slots  (frontend uses this)
router.get('/slots', ctrl.getAvailableSlots);
router.get('/available-slots', ctrl.getAvailableSlots);

router.post('/', authenticate, [
  body('barbershopId').isUUID(),
  body('barberId').isUUID(),
  body('serviceId').isUUID(),
  body('startDatetime').isISO8601(),
  validate
], ctrl.create);

router.get('/my', authenticate, ctrl.getMyAppointments);
router.get('/barber', authenticate, authorize('barber','barbershop_owner','admin_master'), ctrl.getBarberAppointments);
router.get('/barbershop/:barbershopId', authenticate, authorize('barbershop_owner','admin_master'), ctrl.getBarbershopAppointments);

// Support both PATCH and PUT for cancellation and status
router.patch('/:id/cancel', authenticate, [body('reason').optional(), validate], ctrl.cancel);
router.put('/:id/cancel', authenticate, [body('reason').optional(), validate], ctrl.cancel);
router.patch('/:id/status', authenticate, authorize('barber','barbershop_owner','admin_master'), [body('status').isIn(['in_progress','completed','no_show','cancelled']), validate], ctrl.updateStatus);
router.put('/:id/status', authenticate, authorize('barber','barbershop_owner','admin_master'), [body('status').isIn(['in_progress','completed','no_show','cancelled']), validate], ctrl.updateStatus);

module.exports = router;
