const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Checks the Bearer token and loads the user from the database.
const verifyToken = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Send the token as: Authorization: Bearer <token>',
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.name === 'TokenExpiredError' ? 'Token has expired. Please login again' : 'Invalid token',
    });
  }

  const { rows } = await pool.query('SELECT id, full_name AS name, email, role FROM users WHERE id = $1', [payload.id]);
  if (rows.length === 0) {
    return res.status(401).json({ success: false, message: 'User no longer exists. Please login again' });
  }

  req.user = rows[0];
  next();
};

// Only allows users whose role is "admin".
const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required' });
  }
  next();
};

module.exports = { verifyToken, isAdmin };
