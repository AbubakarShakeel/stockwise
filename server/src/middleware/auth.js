import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'stockwise_dev_secret';

// Tracks explicitly logged-out JWT tokens until server restart / token expiry
const revokedTokens = new Set();

export function revokeToken(token) {
  if (token) {
    revokedTokens.add(token);
  }
}

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      userCode: user.user_code || user.userCode,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }

  if (revokedTokens.has(token)) {
    return res.status(401).json({ message: 'Session has been logged out. Please sign in again.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    req.token = token;
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session token. Please log in again.' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Administrator privileges required.' });
  }
  return next();
}
