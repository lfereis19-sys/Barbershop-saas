const { query } = require('../config/database');
const { success, created, notFound, forbidden, badRequest, conflict } = require('../utils/response');

exports.invite = async (req, res, next) => {
  try {
    const { barbershopId } = req.params;
    const { email, name } = req.body;

    const shop = await query('SELECT owner_id, plan FROM barbershops WHERE id=$1', [barbershopId]);
    if (!shop.rows.length) return notFound(res);
    if (shop.rows[0].owner_id !== req.user.id) return forbidden(res);

    const config = require('../config/app');
    const planLimits = config.plans[shop.rows[0].plan];
    if (planLimits.maxBarbers !== -1) {
      const count = await query('SELECT COUNT(*) FROM barbers WHERE barbershop_id=$1 AND is_active=true', [barbershopId]);
      if (parseInt(count.rows[0].count) >= planLimits.maxBarbers) return badRequest(res, `Limite de barbeiros do plano ${shop.rows[0].plan} atingido`);
    }

    let userRow = await query('SELECT id, role FROM users WHERE email=$1', [email.toLowerCase()]);
    let userId;

    if (!userRow.rows.length) {
      const bcrypt = require('bcryptjs');
      const crypto = require('crypto');
      const tempPass = crypto.randomBytes(8).toString('hex');
      const hash = await bcrypt.hash(tempPass, 12);
      const token = crypto.randomBytes(32).toString('hex');
      const newUser = await query(
        `INSERT INTO users (name, email, password_hash, role, email_verification_token) VALUES ($1,$2,$3,'barber',$4) RETURNING id`,
        [name || 'Barbeiro', email.toLowerCase(), hash, token]
      );
      userId = newUser.rows[0].id;
      const emailService = require('../services/email.service');
      await emailService.sendBarberInvite(email, token, name, tempPass);
    } else {
      userId = userRow.rows[0].id;
      if (userRow.rows[0].role === 'client') await query(`UPDATE users SET role='barber' WHERE id=$1`, [userId]);
    }

    const existing = await query('SELECT id FROM barbers WHERE user_id=$1 AND barbershop_id=$2', [userId, barbershopId]);
    if (existing.rows.length) return conflict(res, 'Barbeiro já cadastrado nesta barbearia');

    const { rows } = await query(
      `INSERT INTO barbers (user_id, barbershop_id) VALUES ($1,$2) RETURNING *`,
      [userId, barbershopId]
    );

    // Default working hours
    for (let day = 1; day <= 6; day++) {
      await query(`INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time) VALUES ($1,$2,'09:00','18:00') ON CONFLICT DO NOTHING`, [rows[0].id, day]);
    }
    await query(`INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, is_day_off) VALUES ($1,0,'09:00','13:00',true) ON CONFLICT DO NOTHING`, [rows[0].id]);

    return created(res, rows[0], 'Barbeiro convidado com sucesso');
  } catch (err) { next(err); }
};

exports.getBarberProfile = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT br.*, u.name, u.email, u.phone, u.avatar_url, b.name as barbershop_name FROM barbers br JOIN users u ON br.user_id=u.id JOIN barbershops b ON br.barbershop_id=b.id WHERE br.user_id=$1`,
      [req.user.id]
    );
    if (!rows.length) return notFound(res, 'Perfil de barbeiro não encontrado');
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

exports.updateBarberProfile = async (req, res, next) => {
  try {
    const { bio, specialties, instagram } = req.body;
    const barber = await query('SELECT id FROM barbers WHERE user_id=$1', [req.user.id]);
    if (!barber.rows.length) return notFound(res);

    const { rows } = await query(
      'UPDATE barbers SET bio=$1, specialties=$2, instagram=$3 WHERE id=$4 RETURNING *',
      [bio, specialties, instagram, barber.rows[0].id]
    );
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

exports.getWorkingHours = async (req, res, next) => {
  try {
    const barber = await query('SELECT id FROM barbers WHERE user_id=$1', [req.user.id]);
    if (!barber.rows.length) return notFound(res);
    const { rows } = await query('SELECT * FROM working_hours WHERE barber_id=$1 ORDER BY day_of_week', [barber.rows[0].id]);
    return success(res, rows);
  } catch (err) { next(err); }
};

exports.updateWorkingHours = async (req, res, next) => {
  try {
    const { hours } = req.body;
    const barber = await query('SELECT id FROM barbers WHERE user_id=$1', [req.user.id]);
    if (!barber.rows.length) return notFound(res);
    const barberId = barber.rows[0].id;

    for (const h of hours) {
      await query(
        `INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, is_day_off) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (barber_id, day_of_week) DO UPDATE SET start_time=$3, end_time=$4, is_day_off=$5`,
        [barberId, h.day_of_week, h.start_time, h.end_time, h.is_day_off || false]
      );
    }
    return success(res, null, 'Horários atualizados');
  } catch (err) { next(err); }
};

exports.addBlockedTime = async (req, res, next) => {
  try {
    const { startDatetime, endDatetime, reason } = req.body;
    const barber = await query('SELECT id FROM barbers WHERE user_id=$1', [req.user.id]);
    if (!barber.rows.length) return notFound(res);

    const { rows } = await query(
      'INSERT INTO blocked_times (barber_id, start_datetime, end_datetime, reason) VALUES ($1,$2,$3,$4) RETURNING *',
      [barber.rows[0].id, startDatetime, endDatetime, reason]
    );
    return created(res, rows[0]);
  } catch (err) { next(err); }
};

exports.getServices = async (req, res, next) => {
  try {
    const barber = await query('SELECT id, barbershop_id FROM barbers WHERE user_id=$1', [req.user.id]);
    if (!barber.rows.length) return notFound(res);

    const { rows } = await query(
      'SELECT s.* FROM services s LEFT JOIN barber_services bs ON s.id=bs.service_id AND bs.barber_id=$1 WHERE s.barbershop_id=$2 AND s.is_active=true',
      [barber.rows[0].id, barber.rows[0].barbershop_id]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

exports.listByBarbershop = async (req, res, next) => {
  try {
    const { barbershopId } = req.params;
    const { rows } = await query(
      `SELECT br.id, u.name, u.avatar_url, br.bio, br.specialties, br.rating, br.total_ratings, br.instagram
       FROM barbers br JOIN users u ON br.user_id=u.id WHERE br.barbershop_id=$1 AND br.is_active=true ORDER BY u.name`,
      [barbershopId]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};
