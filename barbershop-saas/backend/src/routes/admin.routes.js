const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/admin.controller');
const svcCtrl = require('../controllers/service.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

router.use(authenticate, authorize('admin_master'));

router.get('/dashboard', ctrl.getDashboard);
router.get('/revenue', ctrl.getRevenue);
router.get('/barbershops', ctrl.listBarbershops);
router.patch('/barbershops/:id/approve', ctrl.approveBarbershop);
router.put('/barbershops/:id/approve', ctrl.approveBarbershop);
router.patch('/barbershops/:id/toggle', ctrl.toggleBarbershop);
router.put('/barbershops/:id/toggle', ctrl.toggleBarbershop);
router.patch('/barbershops/:id/plan', [body('plan').isIn(['basic','pro','enterprise']), body('months').optional().isInt({ min: 1 }), validate], ctrl.updatePlan);
router.put('/barbershops/:id/plan', [body('plan').isIn(['basic','pro','enterprise']), body('months').optional().isInt({ min: 1 }), validate], ctrl.updatePlan);
router.get('/users', ctrl.listUsers);
router.patch('/users/:id/toggle', ctrl.toggleUser);
router.put('/users/:id/toggle', ctrl.toggleUser);

module.exports = router;
