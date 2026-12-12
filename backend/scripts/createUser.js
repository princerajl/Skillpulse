// Usage (inside backend folder):
//   node scripts/createUser.js                      -> admin  admin@skillpulse.com / Admin@123
//   node scripts/createUser.js "Name" email password admin|user
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

const [name = 'Admin', email = 'admin@skillpulse.com', password = 'Admin@123', role = 'admin'] =
  process.argv.slice(2);

(async () => {
  try {
    if (!['admin', 'user'].includes(role)) throw new Error('role must be "admin" or "user"');
    const hash = await bcrypt.hash(password, 10);
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    let result;
    if (existing.rows.length) {
      result = await pool.query(
        `UPDATE users SET full_name = $1, password_hash = $2, role = $3, updated_at = NOW()
         WHERE email = $4 RETURNING id, email, role`,
        [name, hash, role, normalizedEmail]
      );
    } else {
      result = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, role)
         VALUES ($1, $2, $3, $4) RETURNING id, email, role`,
        [name, normalizedEmail, hash, role]
      );
    }
    console.log(`User ready: ${result.rows[0].email} (role: ${result.rows[0].role})`);
    console.log(`Password: ${password}`);
  } catch (err) {
    console.error('Could not create user:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
