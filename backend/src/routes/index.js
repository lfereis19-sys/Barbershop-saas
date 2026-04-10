const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/barbershops', require('./barbershop.routes'));
router.use('/appointments', require('./appointment.routes'));
router.use('/barbers', require('./barber.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/services', require('./service.routes'));
router.use('/reviews', require('./review.routes'));
router.use('/notifications', require('./notification.routes'));

router.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' }));

module.exports = router;
