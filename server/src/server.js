/**
 * ============================================================================
 * FILE: server/src/server.js
 * MODULE: Express REST API Server & Lifecyle Entry Point
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This is the primary backend application entry point for EcoSphere. It initializes
 *   the Express HTTP server, configures CORS and JSON parsing, enforces IPv4-first
 *   DNS lookup (required for Windows Supabase pooler compatibility), establishes
 *   database health routes, mounts the v1 API routes, and attaches centralized
 *   error handling.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - IPv4-first DNS configuration (dns.setDefaultResultOrder)
 *   - Express application instance initialization (app, PORT)
 *   - CORS middleware configured for Vite frontend (http://localhost:5173)
 *   - initDemoTable(): Ensures demo_activities table exists for live testing
 *   - GET /api/health: Service and database connectivity health check
 *   - GET /api/db-status: Supabase PostgreSQL connection pool metadata & roundtrip latency
 *   - GET /api/demo-activities: Fetches recent simulated live transactions
 *   - POST /api/demo-activities: Performs live SQL INSERT into Supabase demo table
 *   - GET /api/emission-factors: Retrieves all 27 seeded official Indian emission factors
 *   - Route Mounting: /api/v1/auth, /api/v1/activities, /api/v1/onboarding
 *   - Centralized errorHandler middleware
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To change backend port -> Edit line 40 (PORT = process.env.PORT || 5000).
 *   - To add new frontend origins to CORS -> Edit lines 45-50.
 *   - To add new API route modules -> Import and mount under Section 4 (lines 160-175).
 * ============================================================================
 */

import 'dotenv/config';
import dns from 'dns';

// ============================================================================
// SYSTEM FIX: ENFORCE IPV4-FIRST DNS RESOLUTION (WINDOWS DUAL-STACK FIX)
// ============================================================================
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

import express from 'express';
import cors from 'cors';
import { pool, db, checkDatabaseHealth } from './db/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { checkGeminiHealth } from './services/aiCoachService.js';
import { emissionFactors } from './db/schema.js';
import authRoutes from './routes/authRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import onboardingRoutes from './routes/onboardingRoutes.js';
import goalRoutes from './routes/goalRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import badgeRoutes from './routes/badgeRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';

// ============================================================================
// SERVER INITIALIZATION & GLOBAL MIDDLEWARE
// ============================================================================
const app = express();
const PORT = process.env.PORT || 5000;

// Trust reverse proxy headers (Render / Vercel HTTPS termination)
app.set('trust proxy', 1);

// Enable Cross-Origin Resource Sharing with credentials for HttpOnly cookies
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((u) => u.trim()).filter(Boolean)
    : [])
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser / health-check requests with no Origin header or whitelisted origins
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true
}));
app.use(express.json());

// ============================================================================
// DATABASE HELPER: ENSURE LIVE DEMO TABLE EXISTS IN SUPABASE
// ============================================================================
async function initDemoTable() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS demo_activities (
        id SERIAL PRIMARY KEY,
        student_name VARCHAR(100) NOT NULL DEFAULT 'Chetan Rao (BMSCE)',
        action_name VARCHAR(255) NOT NULL,
        category VARCHAR(50) NOT NULL,
        co2_kg NUMERIC(6, 3) NOT NULL,
        source_note VARCHAR(150) DEFAULT 'India GHG Program (2015) / Namma Metro CDM',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    console.log('✅ Supabase "demo_activities" table verified and ready.');
  } catch (err) {
    console.error('⚠️ Could not initialize demo table:', err.message);
  }
}

// ============================================================================
// SECTION 1: PUBLIC HEALTH & SYSTEM DIAGNOSTIC ENDPOINTS
// ============================================================================

/**
 * GET /api/health
 * Returns service status, environment, live PostgreSQL connection, and Gemini API status.
 */
app.get('/api/health', async (req, res) => {
  const forceRefresh = req.query.refresh === '1';
  const dbStart = Date.now();

  let database;
  try {
    const dbHealth = await checkDatabaseHealth();
    database = {
      ...dbHealth,
      latencyMs: Date.now() - dbStart
    };
  } catch (err) {
    database = {
      connected: false,
      error: err?.message || 'Database unreachable'
    };
  }

  const gemini = await checkGeminiHealth(forceRefresh);

  res.json({
    success: true,
    service: 'EcoSphere API Engine',
    environment: process.env.NODE_ENV || 'development',
    database,
    gemini
  });
});

/**
 * GET /api/db-status
 * Measures roundtrip database query latency and returns Supabase host metadata.
 */
app.get('/api/db-status', async (req, res, next) => {
  const start = Date.now();
  try {
    const health = await checkDatabaseHealth();
    const countRes = await pool.query('SELECT COUNT(*) FROM demo_activities;');
    const latencyMs = Date.now() - start;

    res.json({
      success: true,
      status: 'Connected',
      engine: 'PostgreSQL 17.11 (Supabase Cloud)',
      host: 'aws-0-ap-south-1.pooler.supabase.com (IPv4 Pooler)',
      database: health.database,
      serverTime: health.serverTime,
      version: health.version,
      table: 'demo_activities',
      totalRecordsInDb: parseInt(countRes.rows[0].count, 10),
      latencyMs: `${latencyMs}ms`
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// SECTION 2: LIVE SIMULATION & DEMO ENDPOINTS
// ============================================================================

/**
 * GET /api/demo-activities
 * Fetches recent 20 live transactions from Supabase demo_activities table.
 */
app.get('/api/demo-activities', async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT * FROM demo_activities ORDER BY id DESC LIMIT 20;'
    );
    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/demo-activities
 * Executes direct SQL INSERT into Supabase PostgreSQL demo table for verification.
 */
app.post('/api/demo-activities', async (req, res, next) => {
  const { studentName, actionName, category, co2Kg, sourceNote } = req.body;
  try {
    const query = `
      INSERT INTO demo_activities (student_name, action_name, category, co2_kg, source_note)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const values = [
      studentName || 'Chetan Rao (BMSCE)',
      actionName || 'Namma Metro Round-Trip (Basavanagudi)',
      category || 'transport',
      co2Kg || 0.188,
      sourceNote || 'Live Supabase transaction from EcoSphere UI'
    ];

    const result = await pool.query(query, values);
    res.json({
      success: true,
      message: 'Transaction successfully persisted into Supabase PostgreSQL Cloud DB!',
      row: result.rows[0]
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// SECTION 3: OFFICIAL EMISSION FACTORS RETRIEVAL
// ============================================================================

/**
 * GET /api/emission-factors
 * Returns the 27 official Indian emission factors seeded in Supabase.
 */
app.get('/api/emission-factors', async (req, res, next) => {
  try {
    const factors = await db.select().from(emissionFactors);
    res.json({
      success: true,
      count: factors.length,
      data: factors
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// SECTION 4: ROUTE MOUNTING (REST API V1)
// ============================================================================
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/onboarding', onboardingRoutes);
app.use('/api/v1/goals', goalRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/badges', badgeRoutes);
app.use('/api/v1/recommendations', recommendationRoutes);

// ============================================================================
// SECTION 5: CENTRALIZED ERROR HANDLING MIDDLEWARE
// ============================================================================
app.use(errorHandler);

// ============================================================================
// SECTION 6: SERVER LISTENER STARTUP
// ============================================================================
app.listen(PORT, async () => {
  console.log(`🚀 EcoSphere Express API server running on http://localhost:${PORT}`);
  await initDemoTable();
});
