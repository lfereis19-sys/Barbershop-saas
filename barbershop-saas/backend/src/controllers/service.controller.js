const { query } = require('../config/database');
const { success, created, notFound, forbidden, badRequest, conflict, paginated } = require('../utils/response');

// ---- SERVICES ----
exports.createService = async (req, res, next) => {
  try {
    const { barbershopId } = req.params;
    const shop = await query('SELECT owner_id, plan FROM barbershops WHERE id=$1', [barbershopId]);
    if (!shop.rows.length) return notFound(res);
    if (shop.rows[0].owner_id !== req.user.id) return forbidden(res);

    const config = require('../config/app');
    const planLimits = config.plans[shop.rows[0].plan];
    if (planLimits.maxServices !== -1) {
      const count = await query('SELECT COUNT(*) FROM services WHERE barbershop_id=$1 AND is_active=true', [barbershopId]);
      if (parseInt(count.rows[0].count) >= planLimits.maxServices) return badRequest(res, `Limite de serviços do plano atingido`);
    }

    const { name, description, duration_minutes, price, category } = req.body;
    const { rows } = await query(
      `INSERT INTO services (barbershop_id, name, description, duration_minutes, price, category) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [barbershopId, name, description, duration_minutes, price, category || 'haircut']
    );
    return created(res, rows[0]);
  } catch (err) { next(err); }
};

exports.updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const svc = await query('SELECT barbershop_id FROM services WHERE id=$1', [id]);
    if (!svc.rows.length) return notFound(res);

    const shop = await query('SELECT owner_id FROM barbershops WHERE id=$1', [svc.rows[0].barbershop_id]);
    if (shop.rows[0].owner_id !== req.user.id) return forbidden(res);

    const { name, description, duration_minutes, price, category, is_active } = req.body;
    const { rows } = await query(
      `UPDATE services SET name=$1,description=$2,duration_minutes=$3,price=$4,category=$5,is_active=$6 WHERE id=$7 RETURNING *`,
      [name, description, duration_minutes, price, category, is_active, id]
    );
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

exports.listServices = async (req, res, next) => {
  try {
    const { barbershopId } = req.params;
    const { rows } = await query('SELECT * FROM services WHERE barbershop_id=$1 AND is_active=true ORDER BY category, name', [barbershopId]);
    return success(res, rows);
  } catch (err) { next(err); }
};

// ---- REVIEWS ----
exports.createReview = async (req, res, next) => {
  try {
    const { appointmentId, rating, comment } = req.body;

    const appt = await query('SELECT * FROM appointments WHERE id=$1 AND client_id=$2', [appointmentId, req.user.id]);
    if (!appt.rows.length) return notFound(res, 'Agendamento não encontrado');
    if (appt.rows[0].status !== 'completed') return badRequest(res, 'Só é possível avaliar agendamentos concluídos');

    const existing = await query('SELECT id FROM reviews WHERE appointment_id=$1', [appointmentId]);
    if (existing.rows.length) return conflict(res, 'Este agendamento já foi avaliado');

    const { rows } = await query(
      `INSERT INTO reviews (appointment_id, barbershop_id, barber_id, client_id, rating, comment) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [appointmentId, appt.rows[0].barbershop_id, appt.rows[0].barber_id, req.user.id, rating, comment]
    );

    // Update barber rating
    await query(
      `UPDATE barbers SET rating = (SELECT AVG(rating) FROM reviews WHERE barber_id=$1), total_ratings = (SELECT COUNT(*) FROM reviews WHERE barber_id=$1) WHERE id=$1`,
      [appt.rows[0].barber_id]
    );

    return created(res, rows[0], 'Avaliação enviada!');
  } catch (err) { next(err); }
};

exports.getBarbershopReviews = async (req, res, next) => {
  try {
    const { barbershopId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const countRes = await query('SELECT COUNT(*) FROM reviews WHERE barbershop_id=$1 AND is_visible=true', [barbershopId]);
    const { rows } = await query(
      `SELECT r.*, u.name as client_name, u.avatar_url as client_avatar, s.name as service_name, bu.name as barber_name
       FROM reviews r JOIN users u ON r.client_id=u.id JOIN appointments a ON r.appointment_id=a.id JOIN services s ON a.service_id=s.id JOIN barbers br ON r.barber_id=br.id JOIN users bu ON br.user_id=bu.id
       WHERE r.barbershop_id=$1 AND r.is_visible=true ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`,
      [barbershopId, limit, offset]
    );
    return paginated(res, rows, parseInt(countRes.rows[0].count), page, limit);
  } catch (err) { next(err); }
};

// ---- NOTIFICATIONS ----
exports.getNotifications = async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50', [req.user.id]);
    const unread = await query('SELECT COUNT(*) FROM notifications WHERE user_id=$1 AND is_read=false', [req.user.id]);
    return success(res, { notifications: rows, unread_count: parseInt(unread.rows[0].count) });
  } catch (err) { next(err); }
};

exports.markNotificationsRead = async (req, res, next) => {
  try {
    await query('UPDATE notifications SET is_read=true WHERE user_id=$1', [req.user.id]);
    return success(res, null, 'Notificações marcadas como lidas');
  } catch (err) { next(err); }
};
