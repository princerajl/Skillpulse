const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// POST /api/auth/login   body: { "email": "...", "password": "..." }
const login = async (req, res) => {
  const { email, password } = req.body || {};

  const errors = [];
  if (typeof email !== 'string' || email.trim() === '') {
    errors.push({ field: 'email', message: 'email is required' });
  }
  if (typeof password !== 'string' || password === '') {
    errors.push({ field: 'password', message: 'password is required' });
  }
  if (errors.length) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }

  const { rows } = await pool.query(
    'SELECT id, full_name, email, password_hash, role FROM users WHERE email = $1',
    [email.trim().toLowerCase()]
  );
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

  return res.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: { id: user.id, name: user.full_name, email: user.email, role: user.role },
    },
  });
};

module.exports = { login };
