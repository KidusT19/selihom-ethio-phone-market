const crypto = require('crypto');

const activeTokens = new Map();
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function issueToken() {
  const token = crypto.randomBytes(24).toString('hex');
  activeTokens.set(token, Date.now() + TOKEN_TTL_MS);
  return token;
}

function revokeToken(token) {
  activeTokens.delete(token);
}

function isValidToken(token) {
  if (!token) return false;
  const expiresAt = activeTokens.get(token);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    activeTokens.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!isValidToken(token)) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  next();
}

module.exports = {
  issueToken,
  revokeToken,
  isValidToken,
  requireAdmin
};
