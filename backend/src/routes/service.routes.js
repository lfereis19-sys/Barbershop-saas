const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('../controllers/service.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

router.get('/barbershop/:barbershopId', controller.listServices);
router.post('/barbershop/:barbershopId', authenticate, authorize('barbershop_owner','admin_master'), [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('duration_minutes').isInt({ min: 5, max: 480 }),
  body('price').isFloat({ min: 0 }),
  validate,
], controller.createService);
router.put('/:id', authenticate, authorize('barbershop_owner','admin_master'), controller.updateService);

module.exports = router;
