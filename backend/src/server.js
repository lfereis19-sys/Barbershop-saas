require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const cron = require('node-cron');
const fs = require('fs');

const config = require('./config/app');
const { testConnection } = require('./config/database');
const logger = require('./utils/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  // ✅ Apenas a URL real do frontend — sem localhost hardcoded em prod
  origin: config.frontendUrl,
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (config.env !== 'test') {
  app.use(morgan('combined', {
    stream: { write: msg => logger.info(msg.trim()) },
    skip: (req) => req.url === '/health',
  }));
}

const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20
});

app.use('/api', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

const uploadDir = path.join(__dirname, '..', config.upload.dir);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

app.get('/health', async (req, res) => {
  const db = await testConnection().catch(() => false);
  res.status(db ? 200 : 503).json({
    status: db ? 'healthy' : 'degraded',
    service: 'BarberPro API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    database: db ? 'connected' : 'disconnected'
  });
});

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/barbershops', require('./routes/barbershop.routes'));
app.use('/api/appointments', require('./routes/appointment.routes'));
app.use('/api/barbers', require('./routes/barber.routes'));
app.use('/api/services', require('./routes/service.routes'));
app.use('/api/reviews', require('./routes/review.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

app.use(notFoundHandler);
app.use(errorHandler);

if (config.env !== 'test') {
  cron.schedule('0 9 * * *', async () => {
    logger.info('Running reminder job...');
    const notifService = require('./services/notification.service');
    await notifService.sendReminders();
  });
}

// ✅ Migration removida daqui — já roda via command no docker-compose
const start = async () => {
  const connected = await testConnection();
  if (!connected) {
    logger.error('Database connection failed');
    process.exit(1);
  }

  app.listen(config.port, () => {
    logger.info(`BarberPro API on port ${config.port} [${config.env}]`);
  });
};

process.on('unhandledRejection', (err) => logger.error('Unhandled rejection:', err));
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception:', err);
  process.exit(1);
});

start();

module.exports = app;