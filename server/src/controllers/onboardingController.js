import { db } from '../db/index.js';
import { onboardingResponses, users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

/**
 * Commute & lifestyle baseline emission factors (matching carbonEngine.js)
 */
const COMMUTE_FACTORS = {
  walking: 0.0,
  bicycle: 0.0,
  ev_scooter: 0.012,
  metro: 0.0125,
  bus_city: 0.015161,
  scooter_petrol: 0.0368,
  bike_100cc: 0.0358,
  bike_150cc: 0.0458,
  bike_bullet: 0.0597,
  auto_cng: 0.10768,
  auto_petrol: 0.1135,
  car_hatchback_petrol: 0.127,
  car_sedan_petrol: 0.153,
  car_cab_shared: 0.065
};

const HOUSING_FACTORS = {
  hostel_room: 0.708,
  hostel_ac_room: 0.708,
  pg_sharing: 0.708,
  independent_flat: 0.708,
  family_home: 0.708,
  family_home_solar: 0.045,
  rooftop_solar: 0.045
};

const DIET_FACTORS = {
  pure_veg: 1.7 * 365,
  jain_veg: 1.5 * 365,
  vegan_indian: 1.25 * 365,
  occasional_nonveg: 2.8 * 365,
  regular_nonveg: 4.6 * 365
};

/**
 * POST /api/v1/onboarding
 * Save or update student onboarding profile and compute annual baselines
 */
export async function saveOnboarding(req, res, next) {
  try {
    const userId = req.user.id;
    const {
      commuteMode = 'metro',
      commuteLegs = null,
      goingDistanceKm = 8,
      comingDistanceKm = 8,
      commuteDaysPerWeek = 5,
      housingType = 'hostel_room',
      electricityKwh = 65,
      dietType = 'pure_veg',
      clothingItemsPerMonth = 1,
      thriftingPref = 'occasional',
      wasteBagsPerWeek = 1.5,
      recyclesRegularly = true
    } = req.body;

    // Calculate baseline components (aligned with carbonEngine.js calculateBaselineAnnual)
    const goingKm = parseFloat(goingDistanceKm);
    const comingKm = parseFloat(comingDistanceKm);
    const daysPerWeek = parseInt(commuteDaysPerWeek, 10);
    const collegeDaysPerYear = daysPerWeek * 36; // 180 college working days per year for 5-day week
    let dailyTransportKg = 0;
    if (Array.isArray(commuteLegs) && commuteLegs.length > 0) {
      dailyTransportKg = commuteLegs.reduce((sum, leg) => {
        const distOneWay = Math.max(0, parseFloat(leg?.distanceKm) || 0);
        const legFactor = COMMUTE_FACTORS[leg?.mode] ?? 0.0125;
        return sum + (distOneWay * 2 * legFactor);
      }, 0);
    } else {
      const factorTransport = COMMUTE_FACTORS[commuteMode] ?? 0.0125;
      dailyTransportKg = (goingKm * 2) * factorTransport;
    }
    const baselineTransportKg = parseFloat((dailyTransportKg * collegeDaysPerYear).toFixed(2));

    const kwhMonthly = parseFloat(electricityKwh);
    const factorEnergy = HOUSING_FACTORS[housingType] ?? 0.708;
    const baselineEnergyKg = parseFloat((kwhMonthly * factorEnergy * 12).toFixed(2));

    const baselineFoodKg = parseFloat((DIET_FACTORS[dietType] ?? (1.7 * 365)).toFixed(2));

    const baselineShoppingKg = 0;
    const baselineWasteKg = 0;

    const baselineTotalKg = parseFloat((
      baselineTransportKg +
      baselineEnergyKg +
      baselineFoodKg
    ).toFixed(2));

    const valuesToSave = {
      userId,
      commuteMode,
      goingDistanceKm: goingKm.toFixed(2),
      comingDistanceKm: comingKm.toFixed(2),
      commuteDaysPerWeek: daysPerWeek,
      housingType,
      electricityKwh: kwhMonthly.toFixed(2),
      dietType,
      clothingItemsPerMonth: '0.0',
      thriftingPref: 'none',
      wasteBagsPerWeek: '0.0',
      recyclesRegularly: false,
      baselineTransportKg: baselineTransportKg.toFixed(2),
      baselineEnergyKg: baselineEnergyKg.toFixed(2),
      baselineFoodKg: baselineFoodKg.toFixed(2),
      baselineShoppingKg: baselineShoppingKg.toFixed(2),
      baselineWasteKg: baselineWasteKg.toFixed(2),
      baselineTotalKg: baselineTotalKg.toFixed(2),
      updatedAt: new Date()
    };

    // Upsert into onboarding_responses
    const existing = await db
      .select()
      .from(onboardingResponses)
      .where(eq(onboardingResponses.userId, userId))
      .limit(1);

    let savedRecord;
    if (existing.length > 0) {
      [savedRecord] = await db
        .update(onboardingResponses)
        .set(valuesToSave)
        .where(eq(onboardingResponses.userId, userId))
        .returning();
    } else {
      [savedRecord] = await db
        .insert(onboardingResponses)
        .values(valuesToSave)
        .returning();
    }

    // Mark user as having completed onboarding
    await db
      .update(users)
      .set({ hasCompletedOnboarding: true, updatedAt: new Date() })
      .where(eq(users.id, userId));

    res.json({
      success: true,
      message: 'Onboarding baseline profile successfully saved in Supabase PostgreSQL!',
      data: {
        commuteMode: savedRecord.commuteMode,
        goingDistanceKm: parseFloat(savedRecord.goingDistanceKm),
        comingDistanceKm: parseFloat(savedRecord.comingDistanceKm),
        commuteDaysPerWeek: savedRecord.commuteDaysPerWeek,
        housingType: savedRecord.housingType,
        electricityKwh: parseFloat(savedRecord.electricityKwh),
        dietType: savedRecord.dietType,
        clothingItemsPerMonth: parseFloat(savedRecord.clothingItemsPerMonth),
        thriftingPref: savedRecord.thriftingPref,
        wasteBagsPerWeek: parseFloat(savedRecord.wasteBagsPerWeek),
        recyclesRegularly: savedRecord.recyclesRegularly,
        baseline: {
          transport: parseFloat(savedRecord.baselineTransportKg),
          energy: parseFloat(savedRecord.baselineEnergyKg),
          food: parseFloat(savedRecord.baselineFoodKg),
          shopping: parseFloat(savedRecord.baselineShoppingKg),
          waste: parseFloat(savedRecord.baselineWasteKg),
          total: parseFloat(savedRecord.baselineTotalKg)
        }
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/onboarding
 * Retrieve saved onboarding baseline for the authenticated user
 */
export async function getOnboarding(req, res, next) {
  try {
    const userId = req.user.id;
    const existing = await db
      .select()
      .from(onboardingResponses)
      .where(eq(onboardingResponses.userId, userId))
      .limit(1);

    if (existing.length === 0) {
      return res.json({
        success: true,
        data: null,
        message: 'No onboarding profile on record for this user.'
      });
    }

    const row = existing[0];
    res.json({
      success: true,
      data: {
        commuteMode: row.commuteMode,
        goingDistanceKm: parseFloat(row.goingDistanceKm),
        comingDistanceKm: parseFloat(row.comingDistanceKm),
        commuteDaysPerWeek: row.commuteDaysPerWeek,
        housingType: row.housingType,
        electricityKwh: parseFloat(row.electricityKwh),
        dietType: row.dietType,
        clothingItemsPerMonth: parseFloat(row.clothingItemsPerMonth),
        thriftingPref: row.thriftingPref,
        wasteBagsPerWeek: parseFloat(row.wasteBagsPerWeek),
        recyclesRegularly: row.recyclesRegularly,
        baseline: {
          transport: parseFloat(row.baselineTransportKg),
          energy: parseFloat(row.baselineEnergyKg),
          food: parseFloat(row.baselineFoodKg),
          shopping: parseFloat(row.baselineShoppingKg),
          waste: parseFloat(row.baselineWasteKg),
          total: parseFloat(row.baselineTotalKg)
        }
      }
    });
  } catch (err) {
    next(err);
  }
}

