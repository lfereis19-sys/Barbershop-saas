const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/errorHandler');

const passwordRules = body('password').isLength({ min: 8 }).withMessage('Mínimo 8 caracteres').matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Deve conter maiúscula, minúscula e número');

router.post('/register', [body('name').trim().isLength({ min: 2 }), body('email').isEmail().normalizeEmail(), passwordRules, validate], ctrl.register);
router.post('/login', [body('email').isEmail().normalizeEmail(), body('password').notEmpty(), validate], ctrl.login);
router.post('/refresh', [body('refreshToken').notEmpty(), validate], ctrl.refreshToken);
router.post('/refresh-token', [body('refreshToken').notEmpty(), validate], ctrl.refreshToken);
router.post('/logout', authenticate, ctrl.logout);
router.get('/me', authenticate, ctrl.me);
router.put('/profile', authenticate, [body('name').trim().isLength({ min: 2 }), validate], ctrl.updateProfile);
router.put('/change-password', authenticate, [body('currentPassword').notEmpty(), passwordRules, validate], ctrl.changePassword);
router.post('/forgot-password', [body('email').isEmail().normalizeEmail(), validate], ctrl.forgotPassword);
router.post('/reset-password', [body('token').notEmpty(), passwordRules, validate], ctrl.resetPassword);
router.get('/verify-email/:token', ctrl.verifyEmail);

module.exports = router;
