const { query } = require('../config/database');
const { success, notFound, paginated } = require('../utils/response');

exports.getDashboard = async (req, res, next) => {
  try {
    const [totalUsers, totalShops, pendingApproval, activeSubscriptions, monthRevenue, recentShops] = await Promise.all([
      query(`SELECT COUNT(*) as count, role FROM users GROUP BY role`),
      query(`SELECT COUNT(*) as count, is_approved FROM barbershops GROUP BY is_approved`),
      query(`SELECT COUNT(*) as count FROM barbershops WHERE is_approved = false AND is_active = true`),
      query(`SELECT plan, COUNT(*) as count FROM barbershops WHERE is_active=true AND is_approved=true GROUP BY plan`),
      query(`SELECT COALESCE(SUM(amount),0) as total FROM subscription_history WHERE created_at >= DATE_TRUNC('month',NOW()) AND status='paid'`),
      query(`SELECT b.*, u.name as owner_name, u.email as owner_email FROM barbershops b JOIN users u ON b.owner_id=u.id ORDER BY b.created_at DESC LIMIT 5`),
    ]);

    return success(res, {
      users_by_role: totalUsers.rows,
      barbershops: totalShops.rows,
      pending_approval: parseInt(pendingApproval.rows[0].count),
      subscriptions: activeSubscriptions.rows,
      month_revenue: parseFloat(monthRevenue.rows[0].total),
      recent_barbershops: recentShops.rows,
    });
  } catch (err) { next(err); }
};

exports.listBarbershops = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, is_approved, plan } = req.query;
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1'; const params = []; let i = 1;

    if (search) { where += ` AND (LOWER(b.name) LIKE LOWER($${i++}) OR LOWER(u.email) LIKE LOWER($${i++}))`; params.push(`%${search}%`, `%${search}%`); }
    if (is_approved !== undefined) { where += ` AND b.is_approved = $${i++}`; params.push(is_approved === 'true'); }
    if (plan) { where += ` AND b.plan = $${i++}`; params.push(plan); }

    const countRes = await query(`SELECT COUNT(*) FROM barbershops b JOIN users u ON b.owner_id=u.id ${where}`, params);
    params.push(limit, offset);

    const { rows } = await query(
      `SELECT b.*, u.name as owner_name, u.email as owner_email,
        (SELECT COUNT(*) FROM barbers WHERE barbershop_id=b.id) as barbers_count,
        (SELECT COUNT(*) FROM appointments WHERE barbershop_id=b.id) as total_appointments
       FROM barbershops b JOIN users u ON b.owner_id=u.id ${where} ORDER BY b.created_at DESC LIMIT $${i++} OFFSET $${i}`,
      params
    );
    return paginated(res, rows, parseInt(countRes.rows[0].count), page, limit);
  } catch (err) { next(err); }
};

exports.approveBarbershop = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `UPDATE barbershops SET is_approved=true, plan_expires_at=NOW()+INTERVAL '30 days' WHERE id=$1 RETURNING *, (SELECT name FROM users WHERE id=owner_id) as owner_name`,
      [id]
    );
    if (!rows.length) return notFound(res);

    const notifService = require('../services/notification.service');
    await notifService.barbershopApproved(rows[0]).catch(console.error);

    return success(res, rows[0], 'Barbearia aprovada');
  } catch (err) { next(err); }
};

exports.toggleBarbershop = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `UPDATE barbershops SET is_active = NOT is_active WHERE id=$1 RETURNING id, name, is_active`,
      [id]
    );
    if (!rows.length) return notFound(res);
    return success(res, rows[0], `Barbearia ${rows[0].is_active ? 'ativada' : 'desativada'}`);
  } catch (err) { next(err); }
};

exports.updatePlan = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { plan, months = 1 } = req.body;
    const { rows } = await query(
      `UPDATE barbershops SET plan=$1, plan_expires_at=NOW()+($2 || ' months')::INTERVAL WHERE id=$3 RETURNING id, name, plan, plan_expires_at`,
      [plan, months, id]
    );
    if (!rows.length) return notFound(res);
    return success(res, rows[0], 'Plano atualizado');
  } catch (err) { next(err); }
};

exports.listUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const offset = (page - 1) * limit;
    let where = 'WHERE 1=1'; const params = []; let i = 1;

    if (search) { where += ` AND (LOWER(name) LIKE LOWER($${i++}) OR LOWER(email) LIKE LOWER($${i++}))`; params.push(`%${search}%`, `%${search}%`); }
    if (role) { where += ` AND role = $${i++}`; params.push(role); }

    const countRes = await query(`SELECT COUNT(*) FROM users ${where}`, params);
    params.push(limit, offset);

    const { rows } = await query(
      `SELECT id,name,email,phone,role,is_active,email_verified,last_login,created_at FROM users ${where} ORDER BY created_at DESC LIMIT $${i++} OFFSET $${i}`,
      params
    );
    return paginated(res, rows, parseInt(countRes.rows[0].count), page, limit);
  } catch (err) { next(err); }
};

exports.toggleUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) return require('../utils/response').badRequest(res, 'Não pode desativar a si mesmo');
    const { rows } = await query(`UPDATE users SET is_active = NOT is_active WHERE id=$1 RETURNING id, name, is_active`, [id]);
    if (!rows.length) return notFound(res);
    return success(res, rows[0]);
  } catch (err) { next(err); }
};

exports.getRevenue = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const start = from || new Date(Date.now() - 30 * 24 * 3600000).toISOString();
    const end = to || new Date().toISOString();

    const [dailyRevenue, planBreakdown, topBarbershops] = await Promise.all([
      query(`SELECT DATE(created_at) as date, COALESCE(SUM(amount),0) as total FROM subscription_history WHERE status='paid' AND created_at BETWEEN $1 AND $2 GROUP BY DATE(created_at) ORDER BY date`, [start, end]),
      query(`SELECT plan, COUNT(*) as count, COALESCE(SUM(amount),0) as revenue FROM subscription_history sh JOIN barbershops b ON sh.barbershop_id=b.id WHERE sh.status='paid' AND sh.created_at BETWEEN $1 AND $2 GROUP BY plan`, [start, end]),
      query(`SELECT b.name, COALESCE(SUM(sh.amount),0) as revenue FROM subscription_history sh JOIN barbershops b ON sh.barbershop_id=b.id WHERE sh.status='paid' AND sh.created_at BETWEEN $1 AND $2 GROUP BY b.id, b.name ORDER BY revenue DESC LIMIT 10`, [start, end]),
    ]);

    return success(res, { daily_revenue: dailyRevenue.rows, plan_breakdown: planBreakdown.rows, top_barbershops: topBarbershops.rows });
  } catch (err) { next(err); }
};
