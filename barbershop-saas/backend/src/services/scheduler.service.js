const cron = require('node-cron');
const { query } = require('../config/database');
const emailService = require('./email.service');
const logger = require('../utils/logger');

exports.initScheduler = () => {
  // Send appointment reminders 24h before
  cron.schedule('0 8 * * *', async () => {
    logger.info('Running appointment reminders job...');
    try {
      const { rows } = await query(`
        SELECT a.*, u.name as client_name, u.email as client_email, s.name as service_name, b.name as barbershop_name, bu.name as barber_name
        FROM appointments a
        JOIN users u ON a.client_id = u.id
        JOIN services s ON a.service_id = s.id
        JOIN barbershops b ON a.barbershop_id = b.id
        JOIN barbers br ON a.barber_id = br.id
        JOIN users bu ON br.user_id = bu.id
        WHERE a.status = 'confirmed'
        AND a.reminder_sent = false
        AND a.start_datetime BETWEEN NOW() + INTERVAL '23 hours' AND NOW() + INTERVAL '25 hours'
      `);

      for (const appt of rows) {
        await emailService.sendAppointmentConfirmation(appt.client_email, {
          clientName: appt.client_name, barbershopName: appt.barbershop_name,
          serviceName: appt.service_name, barberName: appt.barber_name,
          startDatetime: appt.start_datetime, price: appt.price,
        });
        await query('UPDATE appointments SET reminder_sent = true WHERE id = $1', [appt.id]);
      }
      logger.info(`Sent ${rows.length} appointment reminders`);
    } catch (err) { logger.error('Reminder job failed:', err); }
  });

  // Mark no-shows
  cron.schedule('*/30 * * * *', async () => {
    try {
      const { rowCount } = await query(`
        UPDATE appointments SET status = 'no_show'
        WHERE status = 'confirmed'
        AND end_datetime < NOW() - INTERVAL '30 minutes'
      `);
      if (rowCount > 0) logger.info(`Marked ${rowCount} appointments as no-show`);
    } catch (err) { logger.error('No-show job failed:', err); }
  });

  // Deactivate expired subscriptions
  cron.schedule('0 0 * * *', async () => {
    try {
      const { rowCount } = await query(`
        UPDATE barbershops SET is_active = false
        WHERE plan_expires_at < NOW() AND is_active = true AND is_approved = true
      `);
      if (rowCount > 0) logger.warn(`Deactivated ${rowCount} expired subscriptions`);
    } catch (err) { logger.error('Subscription cleanup failed:', err); }
  });

  logger.info('Scheduler initialized');
};
