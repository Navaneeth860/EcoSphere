/**
 * ============================================================================
 * FILE: server/src/utils/token.js
 * MODULE: Zero-Dependency Native Node.js Crypto JWT Engine
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This utility provides JSON Web Token (JWT) signing and verification using
 *   Node.js's built-in `crypto` library. It eliminates external third-party
 *   dependencies (like the jsonwebtoken package), prevents supply-chain risks,
 *   and implements HMAC-SHA256 signature verification.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - JWT_SECRET: Secret key used for signing and verifying tokens
 *   - base64UrlEncode(): Converts strings or Buffers to URL/Cookie-safe Base64URL
 *   - base64UrlDecode(): Reverses Base64URL encoding back to UTF-8 strings
 *   - signToken(): Creates a valid Header.Payload.Signature JWT string
 *   - verifyToken(): Decodes token, validates expiration, and verifies signature
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To change token secret key -> Edit line 35 (JWT_SECRET fallback).
 *   - To modify default token lifespan -> Edit line 55 (default: 7 days in seconds).
 * ============================================================================
 */

import crypto from 'crypto';

// ============================================================================
// CONFIGURATION: CRYPTOGRAPHIC SIGNING SECRET
// ============================================================================
const JWT_SECRET = process.env.JWT_SECRET || 'ecosphere-bmsce-super-secure-jwt-key-2026';

// ============================================================================
// HELPER 1: BASE64URL ENCODING (REPLACES +, /, AND STRIPS = PADDING)
// ============================================================================
function base64UrlEncode(str) {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

// ============================================================================
// HELPER 2: BASE64URL DECODING
// ============================================================================
function base64UrlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) {
    str += '=';
  }
  return Buffer.from(str, 'base64').toString('utf8');
}

// ============================================================================
// METHOD 1: GENERATE & SIGN JWT WITH HMAC-SHA256
// ============================================================================
/**
 * Signs a standard JWT with HMAC-SHA256
 * @param {object} payload - Claims to embed (e.g. { id, email, role })
 * @param {number} expiresInSeconds - Token validity duration (default: 7 days)
 * @returns {string} Encoded JWT token (header.payload.signature)
 */
export function signToken(payload, expiresInSeconds = 7 * 24 * 3600) {
  // 1. Construct Header
  const header = { alg: 'HS256', typ: 'JWT' };
  
  // 2. Add expiration timestamp to payload
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const fullPayload = { ...payload, exp };

  // 3. Base64URL encode header and payload
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  // 4. Compute HMAC-SHA256 signature
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

// ============================================================================
// METHOD 2: VERIFY JWT SIGNATURE & EXPIRATION
// ============================================================================
/**
 * Verifies a standard JWT with HMAC-SHA256
 * @param {string} token - The incoming JWT from cookie or authorization header
 * @returns {object|null} Decoded payload object if valid, or null if expired/tampered
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;

  // Split into Header, Payload, and Signature parts
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, signature] = parts;

  // Re-compute expected signature using secret key
  const expectedSignature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  // Verify signature matches exactly
  if (signature !== expectedSignature) {
    return null;
  }

  // Parse payload and check expiration timestamp
  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null; // Expired
    }
    return payload;
  } catch (e) {
    return null;
  }
}
