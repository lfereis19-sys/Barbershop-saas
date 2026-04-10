const { validationResult } = require('express-validator');
const { badRequest, error } = require('../utils/response');
const logger = require('../utils/logger');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return badRequest(res, 'Dados inválidos', errors.array().map(e => ({ field: e.path, message: e.msg })));
  }
  next();
};

const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    body: req.body,
  });

  if (err.code === '23505') return error(res, 'Registro duplicado', 409);
  if (err.code === '23503') return error(res, 'Referência inválida', 400);
  if (err.code === '22P02') return error(res, 'Formato de dados inválido', 400);
  if (err.type === 'entity.too.large') return error(res, 'Arquivo muito grande', 413);

  const statusCode = err.statusCode || err.status || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'Erro interno do servidor'
    : err.message || 'Erro interno do servidor';

  return error(res, message, statusCode);
};

const notFoundHandler = (req, res) => {
  error(res, `Rota não encontrada: ${req.method} ${req.url}`, 404);
};

module.exports = { validate, errorHandler, notFoundHandler };
