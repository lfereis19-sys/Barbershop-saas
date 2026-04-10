const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { query } = require('../config/database');
const config = require('../config/app');
const { success, created, badRequest, unauthorized, conflict, notFound } = require('../utils/response');
const emailService = require('../services/email.service');

const generateTokens = (userId) => {
  const accessToken = jwt.sign({ userId }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
  const refreshToken = jwt.sign({ userId }, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiresIn });
  return { accessToken, refreshToken };
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length) return conflict(res, 'E-mail já cadastrado');

    const passwordHash = await bcrypt.hash(password, 12);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, phone, role, email_verification_token) VALUES ($1,$2,$3,$4,'client',$5) RETURNING id, name, email, role`,
      [name.trim(), email.toLowerCase(), passwordHash, phone, verificationToken]
    );

    await emailService.sendVerificationEmail(email, verificationToken, name);
    return created(res, { user: rows[0] }, 'Conta criada! Verifique seu e-mail.');
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { rows } = await query(
      'SELECT id, name, email, password_hash, role, is_active, avatar_url FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (!rows.length) return unauthorized(res, 'E-mail ou senha inválidos');
    const user = rows[0];
    if (!user.is_active) return unauthorized(res, 'Conta desativada. Entre em contato com o suporte.');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return unauthorized(res, 'E-mail ou senha inválidos');

    const { accessToken, refreshToken } = generateTokens(user.id);
    await query('UPDATE users SET refresh_token = $1, last_login = NOW() WHERE id = $2', [refreshToken, user.id]);

    const { password_hash, refresh_token, ...safeUser } = user;
    return success(res, { user: safeUser, accessToken, refreshToken }, 'Login realizado com sucesso');
  } catch (err) { next(err); }
};

exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return badRequest(res, 'Refresh token não fornecido');

    const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
    const { rows } = await query('SELECT id, role, is_active, refresh_token FROM users WHERE id = $1', [decoded.userId]);

    if (!rows.length || !rows[0].is_active || rows[0].refresh_token !== refreshToken) {
      return unauthorized(res, 'Refresh token inválido');
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(rows[0].id);
    await query('UPDATE users SET refresh_token = $1 WHERE id = $2', [newRefreshToken, rows[0].id]);

    return success(res, { accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') return unauthorized(res, 'Refresh token inválido ou expirado');
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    await query('UPDATE users SET refresh_token = NULL WHERE id = $1', [req.user.id]);
    return success(res, null, 'Logout realizado');
  } catch (err) { next(err); }
};

exports.me = async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, name, email, phone, avatar_url, role, email_verified, last_login, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const { rows } = await query('SELECT id, name FROM users WHERE email = $1', [email.toLowerCase()]);
    if (!rows.length) return success(res, null, 'Se o e-mail existir, você receberá as instruções.');

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000);
    await query('UPDATE users SET password_reset_token = $1, password_reset_expires = $2 WHERE id = $3', [resetToken, expires, rows[0].id]);
    await emailService.sendPasswordResetEmail(email, resetToken, rows[0].name);

    return success(res, null, 'E-mail de redefinição enviado');
  } catch (err) { next(err); }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const { rows } = await query(
      'SELECT id FROM users WHERE password_reset_token = $1 AND password_reset_expires > NOW()',
      [token]
    );
    if (!rows.length) return badRequest(res, 'Token inválido ou expirado');

    const hash = await bcrypt.hash(password, 12);
    await query('UPDATE users SET password_hash = $1, password_reset_token = NULL, password_reset_expires = NULL WHERE id = $2', [hash, rows[0].id]);
    return success(res, null, 'Senha redefinida com sucesso');
  } catch (err) { next(err); }
};

exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { rows } = await query('SELECT id FROM users WHERE email_verification_token = $1', [token]);
    if (!rows.length) return badRequest(res, 'Token de verificação inválido');

    await query('UPDATE users SET email_verified = true, email_verification_token = NULL WHERE id = $1', [rows[0].id]);
    return success(res, null, 'E-mail verificado com sucesso');
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const { rows } = await query(
      'UPDATE users SET name = $1, phone = $2 WHERE id = $3 RETURNING id, name, email, phone, avatar_url, role',
      [name, phone, req.user.id]
    );
    return success(res, rows[0], 'Perfil atualizado');
  } catch (err) { next(err); }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!valid) return badRequest(res, 'Senha atual incorreta');

    const hash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
    return success(res, null, 'Senha alterada com sucesso');
  } catch (err) { next(err); }
};
