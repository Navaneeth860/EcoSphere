/**
 * ============================================================================
 * FILE: server/src/controllers/recommendationController.js
 * MODULE: Persistent Climate Recommendation Engine & AI Coach Controller
 * ============================================================================
 *
 * DESCRIPTION:
 *   Generates, persists, and manages personalized carbon-reduction
 *   recommendations in Supabase PostgreSQL (`recommendations` table) using
 *   each student's onboarding baseline and live SQL activity totals.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - buildPersonalizedRecommendations(): Evaluates category totals and builds
 *     BMSCE / Bengaluru-calibrated recommendation candidates
 *   - getRecommendations(): GET /api/v1/recommendations (persists & returns list)
 *   - updateRecommendationStatus(): PATCH /api/v1/recommendations/:id/status
 *   - askClimateCoach(): POST /api/v1/recommendations/chat
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To add new recommendation rules or thresholds -> Edit buildPersonalizedRecommendations()
 *   - To customize AI Coach chat responses -> Edit buildCoachReply()
 * ============================================================================
 */

import { and, desc, eq } from 'drizzle-orm';
import { db, pool } from '../db/index.js';
import { onboardingResponses, recommendations } from '../db/schema.js';
import { askGeminiCoach } from '../services/aiCoachService.js';

// ============================================================================
// HELPER: GENERATE BENGALURU / BMSCE RECOMMENDATION CANDIDATES
// ============================================================================
function buildPersonalizedRecommendations(breakdown) {
  const candidates = [];

  if (breakdown.transport > 250 || breakdown.transport >= 0) {
    candidates.push({
      recKey: 'rec_trans_01',
      title: 'Take Namma Metro Green Line to National College / Lalbagh',
      category: 'transport',
      impactKg: '135.00',
      costSavings: 'Save Rs. 1,500/month on petrol & parking',
      difficulty: 'Easy',
      summary:
        'BMSCE is located near National College & South End Circle Metro stations on the Green Line. Namma Metro emits only 0.0125 kg CO2/pax-km vs 0.0368 kg on a Honda Activa, avoiding Bull Temple Road congestion.',
      sourceRef: 'India GHG Program Table 5.1.1 & BMRCL CDM Report'
    });
  }

  if (breakdown.food > 400 || breakdown.food >= 0) {
    candidates.push({
      recKey: 'rec_food_01',
      title: 'Opt for South Indian Canteen Thali & Mess Meals',
      category: 'food',
      impactKg: '240.00',
      costSavings: 'Save Rs. 900/month off food delivery',
      difficulty: 'Easy',
      summary:
        'Traditional Karnataka vegetarian meals (Idli, Dosa, Bisi Bele Bath, Sambar Rice) have a low lifecycle footprint of ~1.7 kg CO2e/day compared to ~4.6 kg for frequent fast-food or non-veg restaurant orders.',
      sourceRef: 'Indian Dietary Carbon Assessments'
    });
  }

  if (breakdown.energy > 300 || breakdown.energy >= 0) {
    candidates.push({
      recKey: 'rec_energy_01',
      title: 'Hostel Geyser Discipline & Bengaluru Weather Ventilation',
      category: 'energy',
      impactKg: '90.00',
      costSavings: 'Save Rs. 350/month in shared hostel bills',
      difficulty: 'Easy',
      summary:
        'Bengaluru climate makes fans and cross-ventilation sufficient year-round. Limiting hostel water geyser usage to 15 mins saves ~1.5 kWh/day (BESCOM Southern Grid factor 0.708 kg CO2/kWh).',
      sourceRef: 'Central Electricity Authority (CEA) Karnataka Regional Grid'
    });
  }

  candidates.push({
    recKey: 'rec_waste_01',
    title: 'Sell VTU Question Banks & Notes to Gandhi Bazaar Gujri',
    category: 'waste',
    impactKg: '40.00',
    costSavings: 'Earn Rs. 150-250 cash per semester',
    difficulty: 'Easy',
    summary:
      'Basavanagudi and Gandhi Bazaar have active local raddi/scrap recyclers (Gujri). Diverting exam notes from BBMP landfills prevents decomposition methane emissions.',
    sourceRef: 'BBMP Solid Waste Management Circular Guidelines'
  });

  if (breakdown.shopping > 90) {
    candidates.push({
      recKey: 'rec_shop_01',
      title: 'Swap Fast Fashion for Campus Thrift & Shared Textbooks',
      category: 'shopping',
      impactKg: '65.00',
      costSavings: 'Save Rs. 1,200/semester on apparel & books',
      difficulty: 'Medium',
      summary:
        'Apparel manufacturing carries high embedded water and carbon (~11 kg CO2 per item). Borrowing lab manuals and thrifting cuts Scope 3 student emissions.',
      sourceRef: 'TERI Sustainable Consumption Guide'
    });
  }

  return candidates;
}

// ============================================================================
// HELPER: FORMAT DB ROW FOR FRONTEND CONSUMPTION
// ============================================================================
function formatRecRow(row) {
  return {
    id: row.id,
    recKey: row.recKey,
    title: row.title,
    category: row.category,
    impactKg: parseFloat(row.impactKg),
    costSavings: row.costSavings,
    difficulty: row.difficulty,
    summary: row.summary,
    sourceRef: row.sourceRef,
    status: row.status,
    updatedAt: row.updatedAt,
    isCloudPersisted: true
  };
}

// ============================================================================
// ROUTE HANDLER 1: GET /api/v1/recommendations
// ============================================================================
export const getRecommendations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [onbRows, actTotalsRes] = await Promise.all([
      db.select().from(onboardingResponses).where(eq(onboardingResponses.userId, userId)).limit(1),
      pool.query(
        `SELECT category, COALESCE(SUM(co2_kg), 0)::float AS total_co2
         FROM activities
         WHERE user_id = $1
         GROUP BY category`,
        [userId]
      )
    ]);

    const onb = onbRows[0];
    const breakdown = {
      transport: onb ? parseFloat(onb.baselineTransportKg) : 320,
      energy: onb ? parseFloat(onb.baselineEnergyKg) : 460,
      food: onb ? parseFloat(onb.baselineFoodKg) : 620,
      shopping: onb ? parseFloat(onb.baselineShoppingKg) : 110,
      waste: onb ? parseFloat(onb.baselineWasteKg) : 45
    };

    for (const row of actTotalsRes.rows) {
      if (breakdown[row.category] !== undefined) {
        breakdown[row.category] += Number(row.total_co2 || 0);
      }
    }

    const sorted = Object.entries(breakdown).sort((a, b) => b[1] - a[1]);
    const [highestCategory, highestAmount] = sorted[0];

    const candidates = buildPersonalizedRecommendations(breakdown);

    // Upsert candidates while preserving existing user status ('adopted' / 'dismissed')
    for (const cand of candidates) {
      await db
        .insert(recommendations)
        .values({
          userId,
          ...cand,
          status: 'active'
        })
        .onConflictDoUpdate({
          target: [recommendations.userId, recommendations.recKey],
          set: {
            title: cand.title,
            impactKg: cand.impactKg,
            costSavings: cand.costSavings,
            summary: cand.summary,
            sourceRef: cand.sourceRef,
            updatedAt: new Date()
          }
        });
    }

    const persisted = await db
      .select()
      .from(recommendations)
      .where(eq(recommendations.userId, userId))
      .orderBy(desc(recommendations.impactKg));

    res.status(200).json({
      success: true,
      highestCategory,
      highestAmount: Math.round(highestAmount),
      breakdown,
      count: persisted.length,
      data: persisted.map(formatRecRow)
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// ROUTE HANDLER 2: PATCH /api/v1/recommendations/:id/status
// ============================================================================
export const updateRecommendationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'adopted', 'dismissed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be one of 'active', 'adopted', or 'dismissed'."
      });
    }

    const [existing] = await db
      .select()
      .from(recommendations)
      .where(and(eq(recommendations.id, id), eq(recommendations.userId, req.user.id)));

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Recommendation not found or unauthorized.'
      });
    }

    const [updated] = await db
      .update(recommendations)
      .set({ status, updatedAt: new Date() })
      .where(and(eq(recommendations.id, id), eq(recommendations.userId, req.user.id)))
      .returning();

    res.status(200).json({
      success: true,
      message: `Recommendation marked as ${status}.`,
      data: formatRecRow(updated)
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// ROUTE HANDLER 3: POST /api/v1/recommendations/chat
// ============================================================================
export const askClimateCoach = async (req, res, next) => {
  try {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      return res.status(400).json({ success: false, message: 'Query text is required.' });
    }

    const [onbRows, summaryRes, categoryRes] = await Promise.all([
      db.select().from(onboardingResponses).where(eq(onboardingResponses.userId, req.user.id)).limit(1),
      pool.query(
        `SELECT COUNT(*)::int AS total_activities, COALESCE(SUM(co2_kg), 0)::float AS total_co2
         FROM activities WHERE user_id = $1`,
        [req.user.id]
      ),
      pool.query(
        `SELECT category, COALESCE(SUM(co2_kg), 0)::float AS total_co2
         FROM activities WHERE user_id = $1 GROUP BY category`,
        [req.user.id]
      )
    ]);

    const onb = onbRows[0];
    const stats = summaryRes.rows[0] || { total_activities: 0, total_co2: 0 };
    const baselineKg = onb ? Math.round(parseFloat(onb.baselineTotalKg)) : 1750;
    const categoryTotals = {};
    for (const row of categoryRes.rows) {
      categoryTotals[row.category] = Number(Number(row.total_co2 || 0).toFixed(2));
    }

    const telemetryUsed = {
      baselineKg,
      loggedActivities: stats.total_activities,
      trackedCo2Kg: Number(stats.total_co2.toFixed(2)),
      categoryTotals
    };

    // Attempt live Gemini AI Coach first; gracefully fall back if unavailable
    const geminiReply = await askGeminiCoach(query, telemetryUsed);
    if (geminiReply) {
      return res.status(200).json({
        success: true,
        data: {
          answer: geminiReply.answer,
          estimatedSavings: geminiReply.estimatedSavings,
          tags: geminiReply.tags,
          source: 'gemini',
          model: geminiReply.model,
          telemetryUsed
        }
      });
    }

    const q = query.toLowerCase();

    let answer;
    let estimatedSavings = '120 kg CO2e/year';
    let tags = ['BMSCE Bengaluru', 'Live SQL Context'];

    if (q.includes('metro') || q.includes('bmtc') || q.includes('activa') || q.includes('commute') || q.includes('bus')) {
      answer =
        `Based on your live profile (${baselineKg} kg baseline, ${stats.total_activities} logged activities totaling ${stats.total_co2.toFixed(2)} kg):\n` +
        `- Namma Metro Green Line (National College): 0.0125 kg CO2/pax-km\n` +
        `- BMTC City Bus: 0.0152 kg CO2/pax-km\n` +
        `- Honda Activa 110cc: 0.0368 kg CO2/km\n` +
        `Switching 3 days/week from two-wheeler to Metro saves ~135 kg CO2e/year.`;
      estimatedSavings = '135 kg CO2e/year';
      tags = ['Namma Metro', 'India GHG Program'];
    } else if (q.includes('hostel') || q.includes('geyser') || q.includes('electricity') || q.includes('bescom')) {
      answer =
        `Using the CEA Southern Regional Grid factor (0.708 kg CO2/kWh for BESCOM Bengaluru):\n` +
        `Cutting hostel geyser runtime by 15 mins/day saves ~1.5 kWh/day (~388 kg CO2e/year) and keeps you eligible for the BMSCE Energy Saver badge (<=60 kWh/month).`;
      estimatedSavings = '90-388 kg CO2e/year';
      tags = ['CEA Southern Grid', 'BESCOM'];
    } else if (q.includes('mess') || q.includes('diet') || q.includes('food') || q.includes('dosa') || q.includes('idli')) {
      answer =
        `South Indian vegetarian canteen meals (Idli, Dosa, Sambar Rice) average ~1.7 kg CO2e/day vs ~4.6 kg/day for frequent non-veg delivery orders. Choosing 4 mess veg days/week saves ~240 kg CO2e/year.`;
      estimatedSavings = '240 kg CO2e/year';
      tags = ['Canteen Diet', 'Low-Carbon Meals'];
    } else if (q.includes('gujri') || q.includes('notes') || q.includes('waste') || q.includes('paper')) {
      answer =
        `Selling 5+ kg of old VTU notes and lab manuals to a Basavanagudi Gujri / Kabadiwala shop (0.05 kg CO2e/kg vs 0.60 kg landfill) avoids methane emissions and automatically unlocks your Namma Gujri Hero badge!`;
      estimatedSavings = '40 kg CO2e/year';
      tags = ['BBMP Circular Waste', 'Gujri Hero'];
    } else {
      answer =
        `Your live Supabase account tracks ${stats.total_activities} logged activities (${stats.total_co2.toFixed(2)} kg CO2e) against an annual baseline of ${baselineKg} kg CO2e. Ask me about Namma Metro commutes, BESCOM hostel power, canteen meals, or Gujri paper recycling for tailored savings!`;
      tags = ['Supabase Telemetry', 'BMSCE Coach'];
    }

    res.status(200).json({
      success: true,
      data: {
        answer,
        estimatedSavings,
        tags,
        source: 'fallback',
        model: 'deterministic-rules',
        telemetryUsed
      }
    });
  } catch (error) {
    next(error);
  }
};

