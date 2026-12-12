const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Identifies the logged-in user from the JWT. The user id ALWAYS comes from the
// token, never from the request body or URL -> users can only touch their own data.
// If your existing auth middleware already does this, use it instead and make sure
// it sets req.userId.
module.exports = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'Authentication required'));
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError(401, 'Invalid or expired token'));
  }

  // Adjust the key if your login API signs the token with a different name.
  const id = Number(payload.id ?? payload.userId ?? payload.sub);
  if (!Number.isInteger(id)) {
    return next(new AppError(401, 'Invalid token payload'));
  }

  req.userId = id;
  next();
};
