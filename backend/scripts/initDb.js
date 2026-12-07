// Usage (inside backend folder): node scripts/initDb.js
// Creates the database (if missing), the opportunities table, and adds a "role" column to users.
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const { Client } = require('pg');
const pool = require('../src/config/db');

const dbName = process.env.DB_NAME || 'skillpulse';

const ensureDatabase = async () => {
  const admin = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: String(process.env.DB_PASSWORD ?? ''),
    database: 'postgres',
  });
  await admin.connect();
  const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (exists.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
    console.log(`Database "${dbName}" created`);
  } else {
    console.log(`Database "${dbName}" already exists`);
  }
  await admin.end();
};

const checkColumns = async (table, required) => {
  const { rows } = await pool.query(
    'SELECT column_name FROM information_schema.columns WHERE table_name = $1',
    [table]
  );
  const have = rows.map((r) => r.column_name);
  const missing = required.filter((c) => !have.includes(c));
  if (missing.length) console.warn(`WARNING: table "${table}" is missing columns: ${missing.join(', ')}`);
};

(async () => {
  try {
    await ensureDatabase();
    const sql = fs.readFileSync(path.resolve(__dirname, '../sql/schema.sql'), 'utf8');
    await pool.query(sql);
    await checkColumns('users', ['id', 'full_name', 'email', 'password_hash', 'role']);
    await checkColumns('opportunities', [
      'id', 'title', 'description', 'organization', 'type', 'location',
      'application_link', 'deadline', 'status', 'created_by', 'created_at', 'updated_at',
    ]);
    console.log('Tables ready: users (with role), opportunities');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
