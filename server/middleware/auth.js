const crypto = require('crypto');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function getSecret() {
  const base = process.env.ADMIN_TOKEN_SECRET || process.env.ADMIN_PIN || '2026';
  return crypto.createHash('sha256').update(`spm-admin:${base}`).digest();
}

function issueToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function revokeToken(_token) {
  // Stateless HMAC tokens are cleared client-side on logout.
}

function isValidToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number(data.exp) > Date.now();
  } catch {
    return false;
  }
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
