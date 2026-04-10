const jwt = require('jsonwebtoken');
const config = require('../config/app');
const { query } = require('../config/database');
const { unauthorized, forbidden } = require('../utils/response');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorized(res, 'Token de acesso não fornecido');
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, config.jwt.secret);

    const { rows } = await query(
      'SELECT id, name, email, role, is_active, avatar_url FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (!rows.length || !rows[0].is_active) {
      return unauthorized(res, 'Usuário não encontrado ou inativo');
    }

    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') return unauthorized(res, 'Token expirado');
    if (err.name === 'JsonWebTokenError') return unauthorized(res, 'Token inválido');
    return unauthorized(res, 'Falha na autenticação');
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return unauthorized(res);
  if (!roles.includes(req.user.role)) return forbidden(res, 'Permissão insuficiente');
  next();
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, config.jwt.secret);
      const { rows } = await query('SELECT id, name, email, role FROM users WHERE id = $1 AND is_active = true', [decoded.userId]);
      if (rows.length) req.user = rows[0];
    }
  } catch (_) {}
  next();
};

module.exports = { authenticate, authorize, optionalAuth };
