const { query } = require('../config/database');
const emailService = require('./email.service');
const whatsappService = require('./whatsapp.service');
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

// Busca dados completos do agendamento para notificações
const enrichAppointment = async (appt) => {
  const [client, barber, shop, service] = await Promise.all([
    query('SELECT name, email, phone FROM users WHERE id=$1', [appt.client_id]),
    query(
      `SELECT u.name, u.email, u.phone, b.id as barber_id
       FROM barbers b JOIN users u ON b.user_id=u.id WHERE b.id=$1`,
      [appt.barber_id]
    ),
    query(
      `SELECT bs.name, bs.whatsapp_instance
       FROM barbershops bs WHERE bs.id=$1`,
      [appt.barbershop_id]
    ),
    query('SELECT name FROM services WHERE id=$1', [appt.service_id]),
  ]);

  return {
    ...appt,
    client_name: client.rows[0]?.name,
    client_email: client.rows[0]?.email,
    client_phone: client.rows[0]?.phone,
    barber_name: barber.rows[0]?.name,
    barber_phone: barber.rows[0]?.phone,
    barbershop_name: shop.rows[0]?.name,
    instance_name: shop.rows[0]?.whatsapp_instance || process.env.EVOLUTION_INSTANCE || 'barbershop',
    service_name: service.rows[0]?.name || appt.service_name || 'Serviço',
  };
};

exports.appointmentCreated = async (appt) => {
  try {
    const enriched = await enrichAppointment(appt);

    // Notificação no sistema
    await create(
      appt.client_id,
      'appointment_confirmed',
      'Agendamento confirmado!',
      `Seu agendamento foi confirmado para ${new Date(appt.start_datetime).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.`
    );

    // Email para o cliente
    if (enriched.client_email) {
      await emailService.sendAppointmentConfirmation(enriched.client_email, enriched).catch((err) =>
        logger.error('Email confirmation error:', err.message)
      );
    }

    // WhatsApp para o cliente
    if (enriched.client_phone) {
      await whatsappService
        .sendAppointmentConfirmationToClient(enriched.client_phone, enriched)
        .catch((err) => logger.error('WhatsApp client confirmation error:', err.message));
    }

    // WhatsApp para o barbeiro/dono da barbearia
    if (enriched.barber_phone) {
      await whatsappService
        .sendNewAppointmentToBarbershop(enriched.barber_phone, enriched)
        .catch((err) => logger.error('WhatsApp barber notification error:', err.message));
    }
  } catch (err) {
    logger.error('appointmentCreated notification error:', err.message);
  }
};

exports.appointmentCancelled = async (appt) => {
  try {
    const enriched = await enrichAppointment(appt);

    // Notificação no sistema
    await create(
      appt.client_id,
      'appointment_cancelled',
      'Agendamento cancelado',
      `Seu agendamento de ${enriched.service_name} foi cancelado.`
    );

    // WhatsApp para o cliente
    if (enriched.client_phone) {
      await whatsappService
        .sendAppointmentCancelledToClient(enriched.client_phone, enriched)
        .catch((err) => logger.error('WhatsApp cancellation error:', err.message));
    }
  } catch (err) {
    logger.error('appointmentCancelled notification error:', err.message);
  }
};

exports.barbershopApproved = async (shop) => {
  try {
    const owner = await query('SELECT email FROM users WHERE id=$1', [shop.owner_id]);
    if (owner.rows[0]?.email) {
      await emailService.sendBarbershopApproved(owner.rows[0].email, shop.name);
    }
    await create(
      shop.owner_id,
      'barbershop_approved',
      'Barbearia aprovada!',
      `Sua barbearia "${shop.name}" foi aprovada.`
    );
  } catch (err) {
    logger.error('barbershopApproved notification error:', err.message);
  }
};

exports.sendReminders = async () => {
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];

    const { rows } = await query(
      `SELECT a.*, u.name as client_name, u.email as client_email, u.phone as client_phone,
              s.name as service_name, bu.name as barber_name,
              bs.name as barbershop_name, bs.whatsapp_instance as instance_name
       FROM appointments a
       JOIN users u ON a.client_id=u.id
       JOIN services s ON a.service_id=s.id
       JOIN barbers b ON a.barber_id=b.id
       JOIN users bu ON b.user_id=bu.id
       JOIN barbershops bs ON a.barbershop_id=bs.id
       WHERE DATE(a.start_datetime) = $1
         AND a.status = 'confirmed'
         AND a.reminder_sent = false`,
      [dateStr]
    );

    for (const appt of rows) {
      // Email
      if (appt.client_email) {
        await emailService.sendAppointmentReminder(appt.client_email, appt).catch((err) =>
          logger.error('Email reminder error:', err.message)
        );
      }

      // WhatsApp
      if (appt.client_phone) {
        await whatsappService
          .sendReminder24h(appt.client_phone, appt)
          .catch((err) => logger.error('WhatsApp reminder error:', err.message));
      }

      await query('UPDATE appointments SET reminder_sent=true WHERE id=$1', [appt.id]);
    }

    logger.info(`Sent ${rows.length} appointment reminders`);
  } catch (err) {
    logger.error('Reminder send error:', err.message);
  }
};