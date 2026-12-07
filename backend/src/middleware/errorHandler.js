const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }
  if (err.code === '23505') {
    return res.status(409).json({ success: false, message: 'A record with this value already exists' });
  }
  if (['22P02', '22003', '22007', '22008', '23502', '23514'].includes(err.code)) {
    return res.status(400).json({ success: false, message: 'Invalid data provided' });
  }
  if (['ECONNREFUSED', 'ENOTFOUND', '57P01', '28P01', '28000', '3D000'].includes(err.code)) {
    console.error('Database connection problem:', err.message);
    return res.status(503).json({ success: false, message: 'Database is currently unavailable' });
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err);
  const isDbError = typeof err.code === 'string' && /^[0-9A-Z]{5}$/.test(err.code);
  return res.status(500).json({
    success: false,
    message: isDbError ? 'Database error occurred' : 'Internal server error',
  });
};

module.exports = { notFound, errorHandler };
