require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const logger = require('../utils/logger');
const config = require('../config/app');

async function seed() {
  logger.info('Seeding database...');

  // Admin Master
  const existingAdmin = await query('SELECT id FROM users WHERE email = $1', [config.env === 'production' ? process.env.ADMIN_EMAIL : 'admin@barberpro.com']);
  if (existingAdmin.rows.length === 0) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123456', 12);
    await query(
      `INSERT INTO users (name, email, password_hash, role, is_active, email_verified) VALUES ($1, $2, $3, 'admin_master', true, true)`,
      [process.env.ADMIN_NAME || 'Admin Master', process.env.ADMIN_EMAIL || 'admin@barberpro.com', hash]
    );
    logger.info('Admin master created: admin@barberpro.com / Admin@123456');
  }

  // Demo barbershop owner
  const demoEmail = 'owner@barbearia.demo';
  const existingOwner = await query('SELECT id FROM users WHERE email = $1', [demoEmail]);
  let ownerId;

  if (existingOwner.rows.length === 0) {
    const hash = await bcrypt.hash('Demo@12345', 12);
    const ownerResult = await query(
      `INSERT INTO users (name, email, password_hash, phone, role, is_active, email_verified) VALUES ($1, $2, $3, $4, 'barbershop_owner', true, true) RETURNING id`,
      ['João Silva (Demo)', demoEmail, hash, '(11) 99999-0001']
    );
    ownerId = ownerResult.rows[0].id;
    logger.info(`Demo owner created: ${demoEmail} / Demo@12345`);
  } else {
    ownerId = existingOwner.rows[0].id;
  }

  // Demo barbershop
  const existingShop = await query('SELECT id FROM barbershops WHERE slug = $1', ['barbearia-classica-demo']);
  let shopId;

  if (existingShop.rows.length === 0) {
    const shopResult = await query(
      `INSERT INTO barbershops (owner_id, name, slug, description, phone, email, address_street, address_number, address_neighborhood, address_city, address_state, address_zip, plan, plan_expires_at, is_active, is_approved)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pro', NOW() + INTERVAL '1 year', true, true) RETURNING id`,
      [ownerId, 'Barbearia Clássica (Demo)', 'barbearia-classica-demo', 'A melhor barbearia da cidade!', '(11) 3333-4444', 'contato@barbearia.demo', 'Rua das Flores', '123', 'Centro', 'São Paulo', 'SP', '01001-000']
    );
    shopId = shopResult.rows[0].id;

    // Services
    const services = [
      { name: 'Corte Masculino', duration: 30, price: 35.00, category: 'haircut' },
      { name: 'Barba', duration: 20, price: 25.00, category: 'beard' },
      { name: 'Corte + Barba', duration: 50, price: 55.00, category: 'combo' },
      { name: 'Hidratação', duration: 40, price: 45.00, category: 'treatment' },
      { name: 'Sobrancelha', duration: 15, price: 15.00, category: 'other' },
    ];
    for (const s of services) {
      await query(
        `INSERT INTO services (barbershop_id, name, duration_minutes, price, category, is_active) VALUES ($1,$2,$3,$4,$5,true)`,
        [shopId, s.name, s.duration, s.price, s.category]
      );
    }

    // Demo barber user
    const barberHash = await bcrypt.hash('Barber@12345', 12);
    const barberUserResult = await query(
      `INSERT INTO users (name, email, password_hash, phone, role, is_active, email_verified) VALUES ($1,$2,$3,$4,'barber',true,true) RETURNING id`,
      ['Carlos Navaja (Demo)', 'barber@barbearia.demo', barberHash, '(11) 99999-0002']
    );
    const barberUserId = barberUserResult.rows[0].id;

    const barberResult = await query(
      `INSERT INTO barbers (user_id, barbershop_id, bio, specialties, is_active) VALUES ($1,$2,$3,$4,true) RETURNING id`,
      [barberUserId, shopId, 'Barbeiro há 10 anos, especialista em cortes clássicos.', ['Corte Clássico','Barba','Navalhação']]
    );
    const barberId = barberResult.rows[0].id;

    // Default working hours Mon-Sat
    for (let day = 1; day <= 6; day++) {
      await query(
        `INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, is_day_off) VALUES ($1,$2,'09:00','18:00',false)`,
        [barberId, day]
      );
    }
    await query(
      `INSERT INTO working_hours (barber_id, day_of_week, start_time, end_time, is_day_off) VALUES ($1,0,'09:00','13:00',false)`,
      [barberId]
    );

    logger.info('Demo data seeded: barber@barbearia.demo / Barber@12345');
  }

  logger.info('Seed completed successfully!');
}

seed().then(() => process.exit(0)).catch(err => {
  logger.error('Seed failed:', err);
  process.exit(1);
});
