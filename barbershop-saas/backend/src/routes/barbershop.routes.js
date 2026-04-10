const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/barbershop.controller');
const svcCtrl = require('../controllers/service.controller');
const barberCtrl = require('../controllers/barber.controller');
const apptCtrl = require('../controllers/appointment.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

router.get('/', ctrl.list);
router.get('/my', authenticate, authorize('barbershop_owner','admin_master'), ctrl.getMyBarbershops);
router.get('/slug/:slug', ctrl.getBySlug);
router.get('/owner/my', authenticate, authorize('barbershop_owner','admin_master'), ctrl.getMyBarbershops);
router.get('/:id', ctrl.getById);
router.get('/:barbershopId/barbers', barberCtrl.listByBarbershop);
router.get('/:barbershopId/services', svcCtrl.listServices);
router.get('/:barbershopId/reviews', svcCtrl.getBarbershopReviews);
router.get('/:id/dashboard', authenticate, authorize('barbershop_owner','admin_master'), ctrl.getDashboard);
router.get('/:barbershopId/appointments', authenticate, authorize('barbershop_owner','admin_master'), apptCtrl.getBarbershopAppointments);

router.post('/', authenticate, authorize('barbershop_owner','admin_master'), [
  body('name').trim().isLength({ min: 2 }),
  body('address_city').notEmpty(),
  body('address_state').isLength({ min: 2, max: 2 }),
  validate
], ctrl.create);
router.put('/:id', authenticate, authorize('barbershop_owner','admin_master'), ctrl.update);

router.post('/:barbershopId/services', authenticate, authorize('barbershop_owner','admin_master'), [
  body('name').trim().isLength({ min: 2 }),
  body('duration_minutes').isInt({ min: 10 }),
  body('price').isFloat({ min: 0 }),
  validate
], svcCtrl.createService);
router.put('/services/:id', authenticate, authorize('barbershop_owner','admin_master'), svcCtrl.updateService);

router.post('/:barbershopId/barbers/invite', authenticate, authorize('barbershop_owner','admin_master'), [
  body('email').isEmail().normalizeEmail(),
  validate
], barberCtrl.invite);

module.exports = router;
