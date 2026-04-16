const { pool } = require('../config/database');
const logger = require('../utils/logger');

const migrations = [
  {
    name: '001_create_extensions',
    sql: `
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE EXTENSION IF NOT EXISTS "pg_trgm";
    `
  },
  {
    name: '002_create_users',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        avatar_url VARCHAR(500),
        role VARCHAR(20) NOT NULL DEFAULT 'client' CHECK (role IN ('admin_master','barbershop_owner','barber','client')),
        is_active BOOLEAN DEFAULT true,
        email_verified BOOLEAN DEFAULT false,
        email_verification_token VARCHAR(255),
        password_reset_token VARCHAR(255),
        password_reset_expires TIMESTAMPTZ,
        last_login TIMESTAMPTZ,
        refresh_token TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    `
  },
  {
    name: '003_create_barbershops',
    sql: `
      CREATE TABLE IF NOT EXISTS barbershops (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(150) NOT NULL,
        slug VARCHAR(150) UNIQUE NOT NULL,
        description TEXT,
        logo_url VARCHAR(500),
        cover_url VARCHAR(500),
        phone VARCHAR(20),
        email VARCHAR(150),
        address_street VARCHAR(200),
        address_number VARCHAR(20),
        address_complement VARCHAR(100),
        address_neighborhood VARCHAR(100),
        address_city VARCHAR(100),
        address_state VARCHAR(2),
        address_zip VARCHAR(10),
        address_lat DECIMAL(10,8),
        address_lng DECIMAL(11,8),
        plan VARCHAR(20) DEFAULT 'basic' CHECK (plan IN ('basic','pro','enterprise')),
        plan_expires_at TIMESTAMPTZ,
        stripe_customer_id VARCHAR(100),
        stripe_subscription_id VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        is_approved BOOLEAN DEFAULT false,
        settings JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_barbershops_owner ON barbershops(owner_id);
      CREATE INDEX IF NOT EXISTS idx_barbershops_slug ON barbershops(slug);
      CREATE INDEX IF NOT EXISTS idx_barbershops_city ON barbershops(address_city);
    `
  },
  {
    name: '004_create_barbers',
    sql: `
      CREATE TABLE IF NOT EXISTS barbers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        barbershop_id UUID NOT NULL REFERENCES barbershops(id) ON DELETE CASCADE,
        bio TEXT,
        specialties TEXT[],
        instagram VARCHAR(100),
        rating DECIMAL(3,2) DEFAULT 0,
        total_ratings INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(user_id, barbershop_id)
      );
      CREATE INDEX IF NOT EXISTS idx_barbers_barbershop ON barbers(barbershop_id);
      CREATE INDEX IF NOT EXISTS idx_barbers_user ON barbers(user_id);
    `
  },
  {
    name: '005_create_services',
    sql: `
      CREATE TABLE IF NOT EXISTS services (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        barbershop_id UUID NOT NULL REFERENCES barbershops(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        price DECIMAL(10,2) NOT NULL,
        image_url VARCHAR(500),
        category VARCHAR(50) DEFAULT 'haircut',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_services_barbershop ON services(barbershop_id);
    `
  },
  {
    name: '006_create_barber_services',
    sql: `
      CREATE TABLE IF NOT EXISTS barber_services (
        barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
        service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
        PRIMARY KEY (barber_id, service_id)
      );
    `
  },
  {
    name: '007_create_working_hours',
    sql: `
      CREATE TABLE IF NOT EXISTS working_hours (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
        day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        is_day_off BOOLEAN DEFAULT false,
        UNIQUE(barber_id, day_of_week)
      );
      CREATE INDEX IF NOT EXISTS idx_working_hours_barber ON working_hours(barber_id);
    `
  },
  {
    name: '008_create_blocked_times',
    sql: `
      CREATE TABLE IF NOT EXISTS blocked_times (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
        start_datetime TIMESTAMPTZ NOT NULL,
        end_datetime TIMESTAMPTZ NOT NULL,
        reason VARCHAR(200),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_blocked_times_barber ON blocked_times(barber_id);
    `
  },
  {
    name: '009_create_appointments',
    sql: `
      CREATE TABLE IF NOT EXISTS appointments (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        barbershop_id UUID NOT NULL REFERENCES barbershops(id) ON DELETE CASCADE,
        barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
        client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
        start_datetime TIMESTAMPTZ NOT NULL,
        end_datetime TIMESTAMPTZ NOT NULL,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','confirmed','in_progress','completed','cancelled','no_show')),
        price DECIMAL(10,2) NOT NULL,
        notes TEXT,
        cancellation_reason TEXT,
        cancelled_by VARCHAR(20),
        cancelled_at TIMESTAMPTZ,
        reminder_sent BOOLEAN DEFAULT false,
        payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','refunded')),
        payment_method VARCHAR(30),
        stripe_payment_intent VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_appointments_barbershop ON appointments(barbershop_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_barber ON appointments(barber_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(client_id);
      CREATE INDEX IF NOT EXISTS idx_appointments_datetime ON appointments(start_datetime);
      CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
    `
  },
  {
    name: '010_create_reviews',
    sql: `
      CREATE TABLE IF NOT EXISTS reviews (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        appointment_id UUID UNIQUE NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
        barbershop_id UUID NOT NULL REFERENCES barbershops(id) ON DELETE CASCADE,
        barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
        client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment TEXT,
        is_visible BOOLEAN DEFAULT true,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_reviews_barbershop ON reviews(barbershop_id);
      CREATE INDEX IF NOT EXISTS idx_reviews_barber ON reviews(barber_id);
    `
  },
  {
    name: '011_create_notifications',
    sql: `
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(200) NOT NULL,
        message TEXT NOT NULL,
        data JSONB DEFAULT '{}',
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(user_id, is_read);
    `
  },
  {
    name: '012_create_subscriptions',
    sql: `
      CREATE TABLE IF NOT EXISTS subscription_history (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        barbershop_id UUID NOT NULL REFERENCES barbershops(id) ON DELETE CASCADE,
        plan VARCHAR(20) NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        status VARCHAR(20) NOT NULL,
        stripe_invoice_id VARCHAR(100),
        period_start TIMESTAMPTZ,
        period_end TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `
  },
  {
    name: '013_create_updated_at_trigger',
    sql: `
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
      $$ language 'plpgsql';

      DO $$ DECLARE t text; BEGIN
        FOR t IN SELECT unnest(ARRAY['users','barbershops','barbers','services','appointments'])
        LOOP
          EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON %I; CREATE TRIGGER set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', t, t);
        END LOOP;
      END $$;
    `
  },
  {
    name: '014_add_whatsapp_to_barbershops',
    sql: `
      ALTER TABLE barbershops
        ADD COLUMN IF NOT EXISTS whatsapp_instance VARCHAR(100),
        ADD COLUMN IF NOT EXISTS whatsapp_token VARCHAR(200),
        ADD COLUMN IF NOT EXISTS whatsapp_status VARCHAR(20) DEFAULT 'disconnected'
          CHECK (whatsapp_status IN ('disconnected', 'connecting', 'connected'));

      CREATE INDEX IF NOT EXISTS idx_barbershops_whatsapp ON barbershops(whatsapp_instance);
    `
  }
];

async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(200) UNIQUE NOT NULL,
        executed_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    for (const migration of migrations) {
      const { rows } = await client.query('SELECT id FROM migrations WHERE name = $1', [migration.name]);
      if (rows.length === 0) {
        logger.info(`Running migration: ${migration.name}`);
        await client.query('BEGIN');
        try {
          await client.query(migration.sql);
          await client.query('INSERT INTO migrations (name) VALUES ($1)', [migration.name]);
          await client.query('COMMIT');
          logger.info(`Migration completed: ${migration.name}`);
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
      } else {
        logger.info(`Skipping migration (already ran): ${migration.name}`);
      }
    }
    logger.info('All migrations completed successfully!');
  } finally {
    client.release();
  }
}

module.exports = { runMigrations };