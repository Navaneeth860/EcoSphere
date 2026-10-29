import { verifyToken } from '../utils/token.js';

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  
  cookieHeader.split(';').forEach(cookie => {
    const parts = cookie.split('=');
    if (parts.length >= 2) {
      const name = parts[0].trim();
      const val = parts.slice(1).join('=').trim();
      try {
        cookies[name] = decodeURIComponent(val);
      } catch (e) {
        cookies[name] = val;
      }
    }
  });
  return cookies;
}

export function extractToken(req) {
  // 1. From Cookie Header
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.ecosphere_token) {
    return cookies.ecosphere_token;
  }

  // 2. From Authorization: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  return null;
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Please sign in.'
      }
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message: 'Session expired or invalid. Please sign in again.'
      }
    });
  }

  req.user = decoded;
  next();
}

export function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access restricted to Campus Sustainability Administrators.'
        }
      });
    }
    next();
  });
}

