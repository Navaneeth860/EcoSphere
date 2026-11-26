/**
 * ============================================================================
 * FILE: server/src/routes/badgeRoutes.js
 * MODULE: Campus Sustainability Badges Router
 * ============================================================================
 *
 * DESCRIPTION:
 *   Mounts authenticated endpoints for listing badges and triggering automated
 *   server-side badge rule evaluation against Supabase telemetry.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - GET  /api/v1/badges          -> Evaluate & return all badges with unlock state
 *   - POST /api/v1/badges/evaluate -> Explicitly re-evaluate badge trigger rules
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To add new badge routes -> Add router.get/post below
 * ============================================================================
 */

import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getBadges, evaluateBadges } from '../controllers/badgeController.js';

const router = express.Router();

// ============================================================================
// PROTECTED ROUTE DEFINITIONS (REQUIRES VALID SESSION COOKIE / JWT)
// ============================================================================
router.use(requireAuth);

router.get('/', getBadges);
router.post('/evaluate', evaluateBadges);

export default router;

