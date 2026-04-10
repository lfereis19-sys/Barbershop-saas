const { query } = require('../config/database');
const emailService = require('./email.service');
const logger = require('../utils/logger');

const create = async (userId, type, title, message, data = {}) => {
  try {
    await query(
      'INSERT INTO notifications (user_id, type, title, message, data) VALUES ($1,$2,$3,$4,$5)',
      [userId, type, title, message, JSON.stringify(data)]
    );
  } catch (err) {
    logger.error('Notification create error:', err.message);
  }
};

exports.appointmentCreated = async (appt) => {
  const [client, barber, shop] = await Promise.all([
    query('SELECT name, email FROM users WHERE id=$1', [appt.client_id]),
    query('SELECT u.name, u.email FROM barbers b JOIN users u ON b.user_id=u.id WHERE b.id=$1', [appt.barber_id]),
    query('SELECT name FROM barbershops WHERE id=$1', [appt.barbershop_id]),
  ]);

  const enriched = {
    ...appt,
    client_name: client.rows[0]?.name,
    barber_name: barber.rows[0]?.name,
    barbershop_name: shop.rows[0]?.name,
    service_name: appt.service_name || 'Serviço',
  };

  await create(appt.client_id, 'appointment_confirmed', 'Agendamento confirmado!', `Seu agendamento foi confirmado.`);
  if (client.rows[0]?.email) await emailService.sendAppointmentConfirmation(client.rows[0].email, enriched);
};

exports.appointmentCancelled = async (appt) => {
  await create(appt.client_id, 'appointment_cancelled', 'Agendamento cancelado', `Seu agendamento foi cancelado.`);
};

exports.barbershopApproved = async (shop) => {
  const owner = await query('SELECT email FROM users WHERE id=$1', [shop.owner_id]);
  if (owner.rows[0]?.email) {
    await emailService.sendBarbershopApproved(owner.rows[0].email, shop.name);
  }
  await create(shop.owner_id, 'barbershop_approved', 'Barbearia aprovada!', `Sua barbearia "${shop.name}" foi aprovada.`);
};

exports.sendReminders = async () => {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    const { rows } = await query(
      `SELECT a.*, u.name as client_name, u.email as client_email, s.name as service_name, bu.name as barber_name
       FROM appointments a JOIN users u ON a.client_id=u.id JOIN services s ON a.service_id=s.id JOIN barbers b ON a.barber_id=b.id JOIN users bu ON b.user_id=bu.id
       WHERE DATE(a.start_datetime) = $1 AND a.status = 'confirmed' AND a.reminder_sent = false`,
      [dateStr]
    );

    for (const appt of rows) {
      await emailService.sendAppointmentReminder(appt.client_email, appt);
      await query('UPDATE appointments SET reminder_sent=true WHERE id=$1', [appt.id]);
    }
    logger.info(`Sent ${rows.length} appointment reminders`);
  } catch (err) {
    logger.error('Reminder send error:', err.message);
  }
};
