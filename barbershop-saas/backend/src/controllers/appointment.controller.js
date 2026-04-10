const { query, getClient } = require('../config/database');
const { success, created, notFound, forbidden, badRequest, conflict, paginated } = require('../utils/response');
const notificationService = require('../services/notification.service');

exports.getAvailableSlots = async (req, res, next) => {
  try {
    const { barberId, serviceId, date } = req.query;
    if (!barberId || !serviceId || !date) return badRequest(res, 'barberId, serviceId e date são obrigatórios');

    const dayOfWeek = new Date(date + 'T12:00:00').getDay();

    const [workingHour, service, blocked, existingAppts] = await Promise.all([
      query('SELECT * FROM working_hours WHERE barber_id=$1 AND day_of_week=$2', [barberId, dayOfWeek]),
      query('SELECT duration_minutes FROM services WHERE id=$1 AND is_active=true', [serviceId]),
      query(`SELECT start_datetime, end_datetime FROM blocked_times WHERE barber_id=$1 AND DATE(start_datetime) = $2`, [barberId, date]),
      query(`SELECT start_datetime, end_datetime FROM appointments WHERE barber_id=$1 AND DATE(start_datetime)=$2 AND status NOT IN ('cancelled','no_show')`, [barberId, date]),
    ]);

    if (!workingHour.rows.length || workingHour.rows[0].is_day_off) return success(res, []);
    if (!service.rows.length) return notFound(res, 'Serviço não encontrado');

    const { start_time, end_time } = workingHour.rows[0];
    const duration = service.rows[0].duration_minutes;
    const slots = [];

    let current = new Date(`${date}T${start_time}`);
    const end = new Date(`${date}T${end_time}`);
    const now = new Date();

    while (current < end) {
      const slotEnd = new Date(current.getTime() + duration * 60000);
      if (slotEnd > end) break;
      if (current > now) {
        const isBusy = [...existingAppts.rows, ...blocked.rows].some(appt => {
          const apptStart = new Date(appt.start_datetime);
          const apptEnd = new Date(appt.end_datetime);
          return current < apptEnd && slotEnd > apptStart;
        });
        if (!isBusy) slots.push(current.toISOString());
      }
      current = new Date(current.getTime() + 30 * 60000);
    }

    return success(res, slots);
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const { barbershopId, barberId, serviceId, startDatetime, notes } = req.body;

    const service = await client.query('SELECT * FROM services WHERE id=$1 AND is_active=true', [serviceId]);
    if (!service.rows.length) { await client.query('ROLLBACK'); return notFound(res, 'Serviço não encontrado'); }

    const endDatetime = new Date(new Date(startDatetime).getTime() + service.rows[0].duration_minutes * 60000);

    // Check availability
    const conflict_ = await client.query(
      `SELECT id FROM appointments WHERE barber_id=$1 AND status NOT IN ('cancelled','no_show') AND (start_datetime, end_datetime) OVERLAPS ($2::timestamptz, $3::timestamptz)`,
      [barberId, startDatetime, endDatetime.toISOString()]
    );
    if (conflict_.rows.length) { await client.query('ROLLBACK'); return conflict(res, 'Horário não disponível'); }

    const { rows } = await client.query(
      `INSERT INTO appointments (barbershop_id,barber_id,client_id,service_id,start_datetime,end_datetime,status,price,notes) VALUES ($1,$2,$3,$4,$5,$6,'confirmed',$7,$8) RETURNING *`,
      [barbershopId, barberId, req.user.id, serviceId, startDatetime, endDatetime.toISOString(), service.rows[0].price, notes]
    );

    await client.query('COMMIT');

    // Send notifications async
    notificationService.appointmentCreated(rows[0]).catch(console.error);

    return created(res, rows[0], 'Agendamento confirmado!');
  } catch (err) { await client.query('ROLLBACK'); next(err); }
  finally { client.release(); }
};

exports.getMyAppointments = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, from, to } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE a.client_id = $1';
    const params = [req.user.id];
    let i = 2;
    if (status) { where += ` AND a.status = $${i++}`; params.push(status); }
    if (from) { where += ` AND a.start_datetime >= $${i++}`; params.push(from); }
    if (to) { where += ` AND a.start_datetime <= $${i++}`; params.push(to); }

    const countRes = await query(`SELECT COUNT(*) FROM appointments a ${where}`, params);
    params.push(limit, offset);

    const { rows } = await query(
      `SELECT a.*, s.name as service_name, s.duration_minutes, b.name as barbershop_name, bu.name as barber_name, bu.avatar_url as barber_avatar,
        (SELECT id FROM reviews WHERE appointment_id = a.id) as review_id
       FROM appointments a JOIN barbershops b ON a.barbershop_id=b.id JOIN services s ON a.service_id=s.id JOIN barbers br ON a.barber_id=br.id JOIN users bu ON br.user_id=bu.id
       ${where} ORDER BY a.start_datetime DESC LIMIT $${i++} OFFSET $${i}`,
      params
    );

    return paginated(res, rows, parseInt(countRes.rows[0].count), page, limit);
  } catch (err) { next(err); }
};

exports.getBarberAppointments = async (req, res, next) => {
  try {
    const { date } = req.query;
    const barberRow = await query('SELECT id FROM barbers WHERE user_id=$1', [req.user.id]);
    if (!barberRow.rows.length) return notFound(res, 'Barbeiro não encontrado');
    const barberId = barberRow.rows[0].id;

    const dateFilter = date ? `AND DATE(a.start_datetime) = $2` : `AND a.start_datetime >= NOW() - INTERVAL '1 day'`;
    const params = date ? [barberId, date] : [barberId];

    const { rows } = await query(
      `SELECT a.*, s.name as service_name, s.duration_minutes, u.name as client_name, u.phone as client_phone, u.avatar_url as client_avatar
       FROM appointments a JOIN services s ON a.service_id=s.id JOIN users u ON a.client_id=u.id
       WHERE a.barber_id=$1 ${dateFilter} AND a.status NOT IN ('cancelled') ORDER BY a.start_datetime ASC`,
      params
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

exports.cancel = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const appt = await query('SELECT * FROM appointments WHERE id=$1', [id]);
    if (!appt.rows.length) return notFound(res);

    const a = appt.rows[0];
    const canCancel = a.client_id === req.user.id || req.user.role === 'admin_master' ||
      (req.user.role === 'barbershop_owner') || (req.user.role === 'barber');

    if (!canCancel) return forbidden(res);
    if (['cancelled', 'completed'].includes(a.status)) return badRequest(res, 'Agendamento não pode ser cancelado');

    const now = new Date();
    const apptStart = new Date(a.start_datetime);
    const hoursUntil = (apptStart - now) / 3600000;
    if (a.client_id === req.user.id && hoursUntil < 2) return badRequest(res, 'Cancelamento permitido apenas com 2h de antecedência');

    const { rows } = await query(
      `UPDATE appointments SET status='cancelled', cancellation_reason=$1, cancelled_by=$2, cancelled_at=NOW() WHERE id=$3 RETURNING *`,
      [reason, req.user.role, id]
    );

    notificationService.appointmentCancelled(rows[0]).catch(console.error);
    return success(res, rows[0], 'Agendamento cancelado');
  } catch (err) { next(err); }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const validTransitions = { confirmed: ['in_progress','no_show','cancelled'], in_progress: ['completed','cancelled'] };

    const appt = await query('SELECT * FROM appointments WHERE id=$1', [id]);
    if (!appt.rows.length) return notFound(res);

    const current = appt.rows[0].status;
    if (!validTransitions[current]?.includes(status)) return badRequest(res, `Não é possível mudar de ${current} para ${status}`);

    const { rows } = await query('UPDATE appointments SET status=$1 WHERE id=$2 RETURNING *', [status, id]);
    return success(res, rows[0], 'Status atualizado');
  } catch (err) { next(err); }
};

exports.getBarbershopAppointments = async (req, res, next) => {
  try {
    const { barbershopId } = req.params;
    const { date, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const shop = await query('SELECT owner_id FROM barbershops WHERE id=$1', [barbershopId]);
    if (!shop.rows.length) return notFound(res);
    if (shop.rows[0].owner_id !== req.user.id && req.user.role !== 'admin_master') return forbidden(res);

    let where = 'WHERE a.barbershop_id = $1';
    const params = [barbershopId];
    let i = 2;
    if (date) { where += ` AND DATE(a.start_datetime) = $${i++}`; params.push(date); }
    if (status) { where += ` AND a.status = $${i++}`; params.push(status); }

    const countRes = await query(`SELECT COUNT(*) FROM appointments a ${where}`, params);
    params.push(limit, offset);

    const { rows } = await query(
      `SELECT a.*, s.name as service_name, u.name as client_name, u.phone as client_phone, bu.name as barber_name
       FROM appointments a JOIN services s ON a.service_id=s.id JOIN users u ON a.client_id=u.id JOIN barbers br ON a.barber_id=br.id JOIN users bu ON br.user_id=bu.id
       ${where} ORDER BY a.start_datetime DESC LIMIT $${i++} OFFSET $${i}`,
      params
    );

    return paginated(res, rows, parseInt(countRes.rows[0].count), page, limit);
  } catch (err) { next(err); }
};
