import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { signToken } from '../utils/token.js';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in ms
};

export async function register(req, res, next) {
  try {
    const { name, email, password, university, major, role } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // Check duplicate email
    const existing = await db.select().from(users).where(eq(users.email, normalizedEmail));
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this college email already exists. Please sign in instead.'
        }
      });
    }

    // Hash password with bcryptjs
    const passwordHash = await bcrypt.hash(password, 10);

    const [newUser] = await db.insert(users).values({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: role || 'student',
      university: university || 'B.M.S. College of Engineering (BMSCE), Basavanagudi, Bengaluru',
      major: major || 'First Year Engineering (Autonomous)',
      avatarUrl: (role === 'admin')
        ? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80'
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      hasCompletedOnboarding: false
    }).returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      university: users.university,
      major: users.major,
      avatarUrl: users.avatarUrl,
      hasCompletedOnboarding: users.hasCompletedOnboarding,
      createdAt: users.createdAt
    });

    // Sign JWT
    const token = signToken({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      name: newUser.name
    });

    res.cookie('ecosphere_token', token, COOKIE_OPTIONS);

    res.status(201).json({
      success: true,
      message: 'Account successfully registered in Supabase!',
      token,
      user: newUser
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // Fetch user from Supabase
    const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail));
    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.'
        }
      });
    }

    // Verify password hash
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.'
        }
      });
    }

    // Sign JWT
    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    });

    res.cookie('ecosphere_token', token, COOKIE_OPTIONS);

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      university: user.university,
      major: user.major,
      avatarUrl: user.avatarUrl,
      hasCompletedOnboarding: user.hasCompletedOnboarding,
      createdAt: user.createdAt
    };

    res.json({
      success: true,
      message: 'Successfully authenticated with Supabase PostgreSQL!',
      token,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  res.clearCookie('ecosphere_token', COOKIE_OPTIONS);
  res.json({
    success: true,
    message: 'Logged out successfully.'
  });
}

export async function me(req, res, next) {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user.id));
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User account no longer exists.'
        }
      });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      university: user.university,
      major: user.major,
      avatarUrl: user.avatarUrl,
      hasCompletedOnboarding: user.hasCompletedOnboarding,
      createdAt: user.createdAt
    };

    res.json({
      success: true,
      user: safeUser
    });
  } catch (err) {
    next(err);
  }
}

