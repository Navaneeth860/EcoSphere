/**
 * ============================================================================
 * FILE: server/src/controllers/badgeController.js
 * MODULE: Automated Campus Sustainability Badge Engine
 * ============================================================================
 *
 * DESCRIPTION:
 *   Evaluates each student's live Supabase activities, onboarding profile, and
 *   completed goals against the badge trigger rules stored in the `badges`
 *   table, automatically awarding newly earned badges into `user_badges`.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - evaluateBadgeRulesForUser(): Queries activities/onboarding/goals and
 *     computes which badge IDs the user has earned
 *   - syncUserBadges(): Idempotently inserts newly unlocked badges into `user_badges`
 *   - getBadges(): GET /api/v1/badges (evaluates + returns all badges with status)
 *   - evaluateBadges(): POST /api/v1/badges/evaluate (explicit evaluation trigger)
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To add or adjust badge unlock thresholds -> Edit evaluateBadgeRulesForUser()
 *   - To change badge response formatting -> Edit formatBadgeCatalog()
 * ============================================================================
 */

import { eq } from 'drizzle-orm';
import { db, pool } from '../db/index.js';
import { badges, userBadges, onboardingResponses } from '../db/schema.js';

// ============================================================================
// HELPER: EVALUATE BADGE TRIGGER RULES AGAINST LIVE SQL TELEMETRY
// ============================================================================
export async function evaluateBadgeRulesForUser(userId) {
  const [activityStatsRes, onboardingRes, goalsRes] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*)::int AS total_activities,
         COUNT(*) FILTER (WHERE category = 'transport' AND subtype IN ('metro', 'bus_city'))::int AS transit_count,
         COALESCE(SUM(quantity) FILTER (WHERE category = 'transport' AND subtype = 'metro'), 0)::float AS metro_km,
         COUNT(*) FILTER (WHERE category = 'transport' AND subtype IN ('walking', 'bicycle', 'walk_cycle', 'cycling'))::int AS active_travel_count,
         COALESCE(SUM(quantity) FILTER (WHERE category = 'waste' AND subtype = 'kabadiwala_recycled'), 0)::float AS gujri_kg,
         COUNT(*) FILTER (WHERE category = 'waste' AND subtype = 'kabadiwala_recycled')::int AS gujri_count,
         COUNT(*) FILTER (WHERE category = 'energy')::int AS energy_count,
         COALESCE(AVG(quantity) FILTER (WHERE category = 'energy'), 999)::float AS avg_energy_kwh,
         COUNT(DISTINCT activity_date)::int AS active_days
       FROM activities
       WHERE user_id = $1`,
      [userId]
    ),
    db
      .select({
        electricityKwh: onboardingResponses.electricityKwh,
        commuteMode: onboardingResponses.commuteMode
      })
      .from(onboardingResponses)
      .where(eq(onboardingResponses.userId, userId))
      .limit(1),
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE status = 'achieved')::int AS achieved_goals
       FROM goals
       WHERE user_id = $1`,
      [userId]
    )
  ]);

  const stats = activityStatsRes.rows[0] || {};
  const electricityKwh = onboardingRes[0] ? parseFloat(onboardingRes[0].electricityKwh) : null;
  const commuteMode = onboardingRes[0]?.commuteMode || null;
  const achievedGoals = goalsRes.rows[0]?.achieved_goals || 0;

  const earnedBadgeIds = [];

  // 1. Namma Metro Rider: >= 10 km metro commute OR >= 2 transit trips OR metro onboarding + 1 transit log
  if (
    (stats.metro_km || 0) >= 10 ||
    (stats.transit_count || 0) >= 2 ||
    (commuteMode === 'metro' && (stats.transit_count || 0) >= 1)
  ) {
    earnedBadgeIds.push('badge_namma_metro');
  }

  // 2. Gandhi Bazaar Pedestrian: >= 1 walking or bicycle trip logged
  if ((stats.active_travel_count || 0) >= 1) {
    earnedBadgeIds.push('badge_gandhi_bazaar');
  }

  // 3. Namma Gujri Hero: >= 5 kg diverted to Gujri / Kabadiwala recycling OR >= 2 scrap logs
  if ((stats.gujri_kg || 0) >= 5 || (stats.gujri_count || 0) >= 2) {
    earnedBadgeIds.push('badge_gujri_hero');
  }

  // 4. BMSCE Energy Saver: Hostel/PG monthly electricity <= 60 kWh OR low logged energy usage
  if (
    (electricityKwh !== null && electricityKwh <= 60) ||
    ((stats.energy_count || 0) >= 1 && (stats.avg_energy_kwh || 999) <= 20)
  ) {
    earnedBadgeIds.push('badge_bmsce_energy');
  }

  // 5. Hasiru Bengaluru Champion: >= 5 active audit days OR >= 1 completed goal OR >= 5 activities
  if ((stats.active_days || 0) >= 5 || achievedGoals >= 1 || (stats.total_activities || 0) >= 5) {
    earnedBadgeIds.push('badge_hasiru_bengaluru');
  }

  return earnedBadgeIds;
}

// ============================================================================
// HELPER: IDEMPOTENTLY INSERT NEWLY EARNED BADGES INTO `user_badges`
// ============================================================================
export async function syncUserBadges(userId) {
  const [allBadges, existingRows, earnedIds] = await Promise.all([
    db.select().from(badges),
    db.select().from(userBadges).where(eq(userBadges.userId, userId)),
    evaluateBadgeRulesForUser(userId)
  ]);

  const existingMap = new Map(existingRows.map((r) => [r.badgeId, r]));
  const validBadgeSet = new Set(allBadges.map((b) => b.id));
  const newlyAwarded = [];

  for (const badgeId of earnedIds) {
    if (validBadgeSet.has(badgeId) && !existingMap.has(badgeId)) {
      const [inserted] = await db
        .insert(userBadges)
        .values({ userId, badgeId })
        .returning();
      existingMap.set(badgeId, inserted);
      newlyAwarded.push(badgeId);
    }
  }

  const catalog = allBadges.map((b) => {
    const awarded = existingMap.get(b.id);
    return {
      id: b.id,
      name: b.name,
      description: b.description,
      desc: b.description,
      icon: b.icon,
      category: b.category,
      triggerRule: b.triggerRule,
      unlocked: Boolean(awarded),
      awardedAt: awarded?.awardedAt || null
    };
  });

  return { catalog, newlyAwarded };
}

// ============================================================================
// ROUTE HANDLER 1: GET /api/v1/badges
// ============================================================================
export const getBadges = async (req, res, next) => {
  try {
    const { catalog, newlyAwarded } = await syncUserBadges(req.user.id);
    const unlockedCount = catalog.filter((b) => b.unlocked).length;

    res.status(200).json({
      success: true,
      count: catalog.length,
      unlockedCount,
      newlyAwarded,
      data: catalog
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// ROUTE HANDLER 2: POST /api/v1/badges/evaluate
// ============================================================================
export const evaluateBadges = async (req, res, next) => {
  try {
    const { catalog, newlyAwarded } = await syncUserBadges(req.user.id);
    const unlockedCount = catalog.filter((b) => b.unlocked).length;

    res.status(200).json({
      success: true,
      message: newlyAwarded.length > 0
        ? `Unlocked ${newlyAwarded.length} new badge(s)!`
        : 'Badge progress evaluated.',
      unlockedCount,
      newlyAwarded,
      data: catalog
    });
  } catch (error) {
    next(error);
  }
};

