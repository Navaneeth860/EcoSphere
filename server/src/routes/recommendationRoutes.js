/**
 * ============================================================================
 * FILE: server/src/routes/recommendationRoutes.js
 * MODULE: Persistent Climate Recommendation Engine Router
 * ============================================================================
 *
 * DESCRIPTION:
 *   Mounts authenticated endpoints for generating/reading persistent climate
 *   recommendations, updating adoption/dismissal status, and querying the AI Coach.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - GET   /api/v1/recommendations            -> Generate/persist & return recommendations
 *   - PATCH /api/v1/recommendations/:id/status -> Mark recommendation active/adopted/dismissed
 *   - POST  /api/v1/recommendations/chat       -> Live telemetry-backed AI Coach reply
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To add new recommendation endpoints -> Add routes below
 * ============================================================================
 */

import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getRecommendations,
  updateRecommendationStatus,
  askClimateCoach
} from '../controllers/recommendationController.js';

const router = express.Router();

// ============================================================================
// PROTECTED ROUTE DEFINITIONS (REQUIRES VALID SESSION COOKIE / JWT)
// ============================================================================
router.use(requireAuth);

router.get('/', getRecommendations);
router.patch('/:id/status', updateRecommendationStatus);
router.post('/chat', askClimateCoach);

export default router;

