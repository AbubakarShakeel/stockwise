import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbDir = path.resolve(__dirname, '../../database');

async function initDb() {
  console.log('Initializing STOCKWISE PostgreSQL schema and seed data...');
  const schemaSql = await fs.readFile(path.join(dbDir, 'schema.sql'), 'utf8');
  const seedSql = await fs.readFile(path.join(dbDir, 'seed.sql'), 'utf8');

  await pool.query(schemaSql);
  await pool.query(seedSql);

  // Ensure default Admin user exists so Admin Console can be accessed right away
  const adminEmail = 'admin@stockwise.com';
  const existingAdmin = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [
    adminEmail,
  ]);
  if (existingAdmin.rowCount === 0) {
    const hash = await bcrypt.hash('Admin@123', 10);
    await pool.query(
      `INSERT INTO users (user_code, name, email, password_hash, phone, address, role)
       VALUES ('ADM-001', 'STOCKWISE Admin', $1, $2, '+92 300 1234567', 'Sector I-8, Islamabad', 'admin')`,
      [adminEmail, hash]
    );
    console.log('Created default admin account: admin@stockwise.com / Admin@123');
  }

  console.log('PostgreSQL initialization completed successfully.');
  await pool.end();
}

initDb().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
