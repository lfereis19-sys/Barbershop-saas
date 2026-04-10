const { query } = require('../config/database');
const { success, created, notFound, forbidden, conflict, paginated } = require('../utils/response');

exports.create = async (req, res, next) => {
  try {
    const { name, description, phone, email, address_street, address_number, address_complement, address_neighborhood, address_city, address_state, address_zip } = req.body;

    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now();
    const existing = await query('SELECT id FROM barbershops WHERE owner_id = $1', [req.user.id]);
    
    // Check plan limits for owner
    const config = require('../config/app');

    const { rows } = await query(
      `INSERT INTO barbershops (owner_id, name, slug, description, phone, email, address_street, address_number, address_complement, address_neighborhood, address_city, address_state, address_zip, plan, plan_expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'basic', NOW() + INTERVAL '30 days') RETURNING *`,
      [req.user.id, name, slug, description, phone, email, address_street, address_number, address_complement, address_neighborhood, address_city, address_state, address_zip]
    );

    return created(res, rows[0], 'Barbearia criada! Aguarde aprovação do administrador.');
  } catch (err) { next(err); }
};

exports.getMyBarbershops = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT b.*, 
        (SELECT COUNT(*) FROM barbers WHERE barbershop_id = b.id AND is_active = true) as barbers_count,
        (SELECT COUNT(*) FROM appointments WHERE barbershop_id = b.id AND status NOT IN ('cancelled')) as total_appointments,
        (SELECT COUNT(*) FROM appointments WHERE barbershop_id = b.id AND DATE(start_datetime) = CURRENT_DATE) as today_appointments
       FROM barbershops b WHERE b.owner_id = $1 ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    return success(res, rows);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `SELECT b.*, u.name as owner_name, u.email as owner_email,
        (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.barbershop_id = b.id) as avg_rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.barbershop_id = b.id) as total_reviews,
        (SELECT COUNT(*) FROM barbers WHERE barbershop_id = b.id AND is_active = true) as barbers_count
       FROM barbershops b JOIN users u ON b.owner_id = u.id WHERE b.id = $1`,
      [id]
    );
    if (!rows.length) return notFound(res, 'Barbearia não encontrada');
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

exports.getBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const { rows } = await query(
      `SELECT b.*,
        (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.barbershop_id = b.id) as avg_rating,
        (SELECT COUNT(*) FROM reviews r WHERE r.barbershop_id = b.id) as total_reviews
       FROM barbershops b WHERE b.slug = $1 AND b.is_active = true AND b.is_approved = true`,
      [slug]
    );
    if (!rows.length) return notFound(res, 'Barbearia não encontrada');

    // Get barbers
    const barbers = await query(
      `SELECT br.id, u.name, u.avatar_url, br.bio, br.specialties, br.rating, br.total_ratings
       FROM barbers br JOIN users u ON br.user_id = u.id WHERE br.barbershop_id = $1 AND br.is_active = true`,
      [rows[0].id]
    );

    // Get services
    const services = await query(
      'SELECT * FROM services WHERE barbershop_id = $1 AND is_active = true ORDER BY category, name',
      [rows[0].id]
    );

    return success(res, { ...rows[0], barbers: barbers.rows, services: services.rows });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const shop = await query('SELECT owner_id FROM barbershops WHERE id = $1', [id]);
    if (!shop.rows.length) return notFound(res);
    if (shop.rows[0].owner_id !== req.user.id && req.user.role !== 'admin_master') return forbidden(res);

    const { name, description, phone, email, address_street, address_number, address_complement, address_neighborhood, address_city, address_state, address_zip, settings } = req.body;

    const { rows } = await query(
      `UPDATE barbershops SET name=$1,description=$2,phone=$3,email=$4,address_street=$5,address_number=$6,address_complement=$7,address_neighborhood=$8,address_city=$9,address_state=$10,address_zip=$11,settings=COALESCE($12::jsonb,settings) WHERE id=$13 RETURNING *`,
      [name, description, phone, email, address_street, address_number, address_complement, address_neighborhood, address_city, address_state, address_zip, settings ? JSON.stringify(settings) : null, id]
    );
    return success(res, rows[0], 'Barbearia atualizada');
  } catch (err) { next(err); }
};

exports.getDashboard = async (req, res, next) => {
  try {
    const { id } = req.params;
    const shop = await query('SELECT owner_id FROM barbershops WHERE id = $1', [id]);
    if (!shop.rows.length) return notFound(res);
    if (shop.rows[0].owner_id !== req.user.id && req.user.role !== 'admin_master') return forbidden(res);

    const [todayAppts, weekRevenue, totalClients, monthAppts, recentAppts] = await Promise.all([
      query(`SELECT COUNT(*) as count FROM appointments WHERE barbershop_id=$1 AND DATE(start_datetime)=CURRENT_DATE AND status NOT IN ('cancelled')`, [id]),
      query(`SELECT COALESCE(SUM(price),0) as total FROM appointments WHERE barbershop_id=$1 AND start_datetime >= DATE_TRUNC('week',NOW()) AND status='completed'`, [id]),
      query(`SELECT COUNT(DISTINCT client_id) as count FROM appointments WHERE barbershop_id=$1`, [id]),
      query(`SELECT status, COUNT(*) as count FROM appointments WHERE barbershop_id=$1 AND start_datetime >= DATE_TRUNC('month',NOW()) GROUP BY status`, [id]),
      query(`SELECT a.*, u.name as client_name, s.name as service_name, bu.name as barber_name FROM appointments a JOIN users u ON a.client_id=u.id JOIN services s ON a.service_id=s.id JOIN barbers b ON a.barber_id=b.id JOIN users bu ON b.user_id=bu.id WHERE a.barbershop_id=$1 ORDER BY a.start_datetime DESC LIMIT 10`, [id]),
    ]);

    return success(res, {
      today_appointments: parseInt(todayAppts.rows[0].count),
      week_revenue: parseFloat(weekRevenue.rows[0].total),
      total_clients: parseInt(totalClients.rows[0].count),
      month_by_status: monthAppts.rows,
      recent_appointments: recentAppts.rows,
    });
  } catch (err) { next(err); }
};

exports.list = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, city, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE b.is_active = true AND b.is_approved = true';
    const params = [];
    let paramIdx = 1;

    if (city) { whereClause += ` AND LOWER(b.address_city) LIKE LOWER($${paramIdx++})`; params.push(`%${city}%`); }
    if (search) { whereClause += ` AND (LOWER(b.name) LIKE LOWER($${paramIdx++}) OR LOWER(b.description) LIKE LOWER($${paramIdx++}))`; params.push(`%${search}%`, `%${search}%`); }

    const countRes = await query(`SELECT COUNT(*) FROM barbershops b ${whereClause}`, params);
    const total = parseInt(countRes.rows[0].count);

    params.push(limit, offset);
    const { rows } = await query(
      `SELECT b.id, b.name, b.slug, b.logo_url, b.address_city, b.address_state, b.address_neighborhood, b.phone,
        COALESCE(AVG(r.rating), 0) as avg_rating, COUNT(r.id) as total_reviews
       FROM barbershops b LEFT JOIN reviews r ON b.id = r.barbershop_id ${whereClause} GROUP BY b.id ORDER BY avg_rating DESC LIMIT $${paramIdx++} OFFSET $${paramIdx}`,
      params
    );

    return paginated(res, rows, total, page, limit);
  } catch (err) { next(err); }
};
