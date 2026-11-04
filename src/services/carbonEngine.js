/**
 * ============================================================================
 * FILE: src/services/carbonEngine.js
 * MODULE: Deterministic Carbon Calculation Engine (Indian Regional Standards)
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This file is the central mathematical engine of EcoSphere. It converts real-world
 *   student activities (transit, electricity usage, diets, shopping, and waste)
 *   into kilogram equivalents of Carbon Dioxide (kg CO2e).
 * 
 * SCIENTIFIC STANDARDS USED:
 *   1. CEA (Central Electricity Authority) Baseline Database v19 for Karnataka & Southern Grid (0.708 - 0.716 kg CO2/kWh).
 *   2. India GHG Program (WRI India, TERI, CII) Road Transport Emission Factors.
 *   3. BMRCL Clean Development Mechanism (CDM) for Namma Metro (0.0125 kg CO2/passenger-km).
 *   4. CIRT STU Empirical Dataset for BMTC Bus routes (0.015161 kg CO2/passenger-km).
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - INDIA_EMISSION_FACTORS: Master dictionary of conversion factors for all categories.
 *   - calculateActivityEmission(): Computes emissions for a single logged user activity.
 *   - calculateBaselineAnnual(): Computes annual footprint breakdown from onboarding survey.
 *   - getTreeEquivalents(): Translates CO2 kg to native Karnataka tree-absorption equivalents.
 *   - getStudentBenchmarkComparison(): Evaluates footprint against BMSCE student average (1,750 kg/yr).
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To adjust or add Transit Emission Factors -> Edit INDIA_EMISSION_FACTORS.transport (around line 40).
 *   - To adjust Electricity Grid factor -> Edit INDIA_EMISSION_FACTORS.energy (around line 75).
 *   - To adjust Diet Multipliers -> Edit INDIA_EMISSION_FACTORS.food (around line 90).
 *   - To change Waste & Kabadiwala Factors -> Edit INDIA_EMISSION_FACTORS.waste (around line 110).
 *   - To change Commute Split Math (going/return distances) -> Edit calculateBaselineAnnual() (around line 140).
 * ============================================================================
 */

// ============================================================================
// SECTION 1: MASTER EMISSION FACTORS DICTIONARY (GOVERNMENT OF INDIA STANDARDS)
// ============================================================================
export const INDIA_EMISSION_FACTORS = {

  // --- SUBSECTION 1.1: TRANSPORTATION FACTORS (kg CO2 per passenger-km) ---
  // Source: India GHG Program Tables 5.1.1, 5.2.1, 5.3.1, 5.4.1 & BMRCL CDM
  transport: {
    // Zero-emission non-motorized transit
    walking: { 
      factor: 0.0, 
      unit: 'kg CO₂/km', 
      label: 'Walking / Foot (Basavanagudi/Bull Temple Road)', 
      source: 'Zero operational' 
    },
    bicycle: { 
      factor: 0.0, 
      unit: 'kg CO₂/km', 
      label: 'Bicycle / Yulu Miracle Cycle', 
      source: 'Zero operational' 
    },
    
    // Electric Two-Wheelers (Charged via Southern Grid)
    ev_scooter: { 
      factor: 0.012, 
      unit: 'kg CO₂/km', 
      label: 'Electric Scooter (Ather 450X / Ola S1)', 
      source: 'BESCOM / CEA Grid Karnataka' 
    },
    
    // Mass Public Transit (Namma Metro & BMTC)
    metro: { 
      factor: 0.0125, 
      unit: 'kg CO₂/passenger-km', 
      label: 'Namma Metro Green/Purple Line (National College / Lalbagh / South End Circle)', 
      source: 'BMRCL Clean Development Mechanism (CDM)' 
    },
    bus_city: { 
      factor: 0.015161, 
      unit: 'kg CO₂/passenger-km', 
      label: 'BMTC City Bus (Bengaluru Metropolitan Transport Corp / Vajra Volvo)', 
      source: 'India GHG Program Table 5.4.1 (CIRT STU data)' 
    },

    // Motorized Two-Wheelers (Petrol Motorcycles & Scooters)
    scooter_petrol: { 
      factor: 0.0368, 
      unit: 'kg CO₂/km', 
      label: 'Petrol Scooter (<110cc Honda Activa / TVS Jupiter / Dio)', 
      source: 'India GHG Program Table 5.1.1' 
    },
    bike_100cc: { 
      factor: 0.0358, 
      unit: 'kg CO₂/km', 
      label: 'Motorcycle (<100cc Hero Splendor / Platina)', 
      source: 'India GHG Program Table 5.1.1' 
    },
    bike_150cc: { 
      factor: 0.0458, 
      unit: 'kg CO₂/km', 
      label: 'Motorcycle (<200cc Bajaj Pulsar / TVS Apache / Yamaha FZ)', 
      source: 'India GHG Program Table 5.1.1' 
    },
    bike_bullet: { 
      factor: 0.0597, 
      unit: 'kg CO₂/km', 
      label: 'Motorcycle (<500cc Royal Enfield Classic 350 / Hunter)', 
      source: 'India GHG Program Table 5.1.1' 
    },

    // Three-Wheelers (Bengaluru Auto-rickshaws)
    auto_cng: { 
      factor: 0.10768, 
      unit: 'kg CO₂/km', 
      label: 'Namma Auto Rickshaw (LPG / CNG / Electric Auto)', 
      source: 'India GHG Program Table 5.2.1' 
    },
    auto_petrol: { 
      factor: 0.1135, 
      unit: 'kg CO₂/km', 
      label: 'Namma Auto Rickshaw (Petrol 2-Stroke/4-Stroke)', 
      source: 'India GHG Program Table 5.2.1' 
    },

    // Passenger Cars (Single Occupant & Shared Cabs)
    car_hatchback_petrol: { 
      factor: 0.127, 
      unit: 'kg CO₂/km', 
      label: 'Hatchback Petrol (<1000cc Swift / i10 / Tiago)', 
      source: 'India GHG Program Table 5.3.1' 
    },
    car_sedan_petrol: { 
      factor: 0.153, 
      unit: 'kg CO₂/km', 
      label: 'Sedan Petrol (<1400cc Honda City / Dzire / Verna)', 
      source: 'India GHG Program Table 5.3.1' 
    },
    car_cab_shared: { 
      factor: 0.065, 
      unit: 'kg CO₂/passenger-km', 
      label: 'Shared Cab / Ola / Uber Shuttle (South Bengaluru)', 
      source: 'India GHG Program' 
    },
  },
  
  // --- SUBSECTION 1.2: RESIDENTIAL ELECTRICITY FACTORS (kg CO2 per kWh) ---
  // Source: Central Electricity Authority (CEA) Baseline v19 for Karnataka / BESCOM
  energy: {
    hostel_room: { 
      factor: 0.708, 
      unit: 'kg CO₂/kWh', 
      defaultKwhPerMonth: 60, 
      label: 'BMSCE Campus Hostel Room (Shared lights, fan, study lamp)' 
    },
    hostel_ac_room: { 
      factor: 0.708, 
      unit: 'kg CO₂/kWh', 
      defaultKwhPerMonth: 120, 
      label: 'Hostel Room with Geyser & High Load' 
    },
    pg_sharing: { 
      factor: 0.708, 
      unit: 'kg CO₂/kWh', 
      defaultKwhPerMonth: 85, 
      label: 'Basavanagudi / Hanumanthnagar / Jayanagar PG Room' 
    },
    independent_flat: { 
      factor: 0.708, 
      unit: 'kg CO₂/kWh', 
      defaultKwhPerMonth: 170, 
      label: 'Shared Student 2BHK/3BHK Flat (Banashankari / Gandhi Bazaar)' 
    },
    rooftop_solar: { 
      factor: 0.045, 
      unit: 'kg CO₂/kWh', 
      defaultKwhPerMonth: 75, 
      label: 'BMSCE Rooftop Solar Tariff' 
    }
  },

  // --- SUBSECTION 1.3: FOOD & DIET PROFILE FACTORS (kg CO2e per day) ---
  // Source: Canteen & Traditional South Indian Diet Empirical Studies
  food: {
    pure_veg: { 
      factor: 1.7, 
      unit: 'kg CO₂e/day', 
      label: 'South Indian Vegetarian (Dosa, Idli-Vada, Bisibelebath, Sambar Rice, Curd)' 
    },
    jain_veg: { 
      factor: 1.5, 
      unit: 'kg CO₂e/day', 
      label: 'Jain Vegetarian (Rootless traditional South Indian satvik meal)' 
    },
    vegan_indian: { 
      factor: 1.25, 
      unit: 'kg CO₂e/day', 
      label: '100% Plant-Based Vegan (Filter coffee with plant milk, no ghee/curd)' 
    },
    occasional_nonveg: { 
      factor: 2.8, 
      unit: 'kg CO₂e/day', 
      label: 'Eggitarian / Weekend Non-Veg (Eggs, Military Hotel Chicken Biryani once a week)' 
    },
    regular_nonveg: { 
      factor: 4.6, 
      unit: 'kg CO₂e/day', 
      label: 'Regular Non-Vegetarian (Frequent chicken, mutton, or fish)' 
    }
  },

  // --- SUBSECTION 1.4: SHOPPING & GOODS FACTORS (kg CO2e per item) ---
  // Source: VTU Academic Supplies & Bengaluru Apparel Supply Chain Studies
  shopping: {
    clothing_desi: { 
      factor: 7.5, 
      unit: 'kg CO₂e/item', 
      label: 'New Cotton Kurta / Shirt / Jeans from Commercial Street / Jayanagar 4th Block' 
    },
    thrift_clothes: { 
      factor: 0.8, 
      unit: 'kg CO₂e/item', 
      label: 'Thrifted / Pre-loved Clothes (Flea Markets / Student Swap)' 
    },
    books_photocopy: { 
      factor: 1.0, 
      unit: 'kg CO₂e/bundle', 
      label: 'VTU / BMSCE Engineering Xerox Notes & Textbooks' 
    },
    electronics: { 
      factor: 68.0, 
      unit: 'kg CO₂e/item', 
      label: 'Laptop / Mobile replacement (SP Road electronics amortized)' 
    }
  },

  // --- SUBSECTION 1.5: SOLID WASTE & RECYCLING FACTORS (kg CO2e per kg) ---
  // Source: BBMP Municipal Solid Waste Baseline & Kabadiwala Diverted Landfill Studies
  waste: {
    municipal_dump: { 
      factor: 0.60, 
      unit: 'kg CO₂e/kg', 
      label: 'BBMP Mixed Waste to Landfill' 
    },
    kabadiwala_recycled: { 
      factor: 0.05, 
      unit: 'kg CO₂e/kg', 
      label: 'Given to Local Bengaluru Raddi / Gujri Shop (Kabadiwala)' 
    },
    hostel_compost: { 
      factor: 0.035, 
      unit: 'kg CO₂e/kg', 
      label: 'BMSCE Hostel Wet Waste Composted / Bio-digester' 
    }
  }
};

// ============================================================================
// SECTION 2: SINGLE ACTIVITY EMISSION CALCULATOR
// ============================================================================
/**
 * FUNCTION: calculateActivityEmission
 * PURPOSE: Multiplies user quantity by the respective Indian emission factor.
 * PARAMETERS:
 *   - category (string): 'transport', 'energy', 'food', 'shopping', or 'waste'
 *   - subtype (string): Mode key matching INDIA_EMISSION_FACTORS (e.g. 'metro')
 *   - quantity (number): Distance in km, electricity in kWh, or items count
 * RETURNS: (number) Total calculated CO2 in kilograms rounded to 3 decimal places.
 */
export function calculateActivityEmission(category, subtype, quantity) {
  const numQuantity = Math.max(0, parseFloat(quantity) || 0);
  const factorGroup = INDIA_EMISSION_FACTORS[category];
  if (!factorGroup || !factorGroup[subtype]) {
    return 0;
  }
  const factor = factorGroup[subtype].factor;
  return parseFloat((numQuantity * factor).toFixed(3));
}

// ============================================================================
// SECTION 3: ANNUAL BASELINE FOOTPRINT CALCULATOR (COMMUTE-SPLIT MODEL)
// ============================================================================
/**
 * FUNCTION: calculateBaselineAnnual
 * PURPOSE: Aggregates annual student carbon baseline across 5 lifestyle categories
 *          using the asymmetric Going & Coming commute model for BMSCE students.
 * PARAMETERS:
 *   - onboardingData (object): Form responses collected during initial setup.
 * RETURNS: (object) Total annual kg CO2 and breakdown by category.
 */
export function calculateBaselineAnnual(onboardingData) {
  // Fallback defaults if onboarding data has not been provided yet
  if (!onboardingData) {
    return {
      total: 1540,
      breakdown: { transport: 380, energy: 510, food: 590, shopping: 40, waste: 20 }
    };
  }

  // --- CALCULATION BLOCK 3.1: COMMUTE (GOING + COMING ASYMMETRIC SPLIT) ---
  // Default: 180 college working days per year (approx. 36 academic weeks * 5 days)
  const collegeDaysPerYear = 180;
  const goingKm = parseFloat(onboardingData.goingDistanceKm) || parseFloat(onboardingData.commuteDistanceKm) || 7.5;
  const comingKm = parseFloat(onboardingData.comingDistanceKm) || goingKm;
  const roundTripKm = goingKm + comingKm;

  const transportFactor = (
    INDIA_EMISSION_FACTORS.transport[onboardingData.commuteMode] || 
    INDIA_EMISSION_FACTORS.transport.metro || 
    INDIA_EMISSION_FACTORS.transport.bus_city
  ).factor;
  
  const transportTotal = roundTripKm * transportFactor * collegeDaysPerYear;

  // --- CALCULATION BLOCK 3.2: ELECTRICITY (BESCOM GRID FACTOR: 0.708 kg/kWh) ---
  const energyKwhPerMonth = parseFloat(onboardingData.electricityKwh) || 60;
  const energyFactor = 0.708;
  const energyTotal = energyKwhPerMonth * 12 * energyFactor;

  // --- CALCULATION BLOCK 3.3: DIET (ANNUALIZED 365 DAYS) ---
  const dietDayFactor = (
    INDIA_EMISSION_FACTORS.food[onboardingData.dietType] || 
    INDIA_EMISSION_FACTORS.food.pure_veg
  ).factor;
  const foodTotal = dietDayFactor * 365;

  // --- CALCULATION BLOCK 3.4: SHOPPING & SUPPLIES (THRIFTING DISCOUNT APPLIED) ---
  const newGarmentsYear = (parseFloat(onboardingData.clothingItemsPerMonth) || 1) * 12;
  const isThrift = onboardingData.thriftingPref === 'mostly_thrift';
  const clothFactor = isThrift ? 0.8 : 7.5;
  const shoppingTotal = newGarmentsYear * clothFactor + 20;

  // --- CALCULATION BLOCK 3.5: WASTE & RADDI RECYCLING (KABADIWALA DIVERSION) ---
  const wasteKgWeek = (parseFloat(onboardingData.wasteBagsPerWeek) || 1.5) * 2;
  const recyclingCredit = onboardingData.recyclesRegularly ? 0.35 : 1.0;
  const wasteTotal = wasteKgWeek * 52 * 0.60 * recyclingCredit;

  // --- SUMMATION & RETURN ---
  const total = Math.round(transportTotal + energyTotal + foodTotal + shoppingTotal + wasteTotal);

  return {
    total,
    breakdown: {
      transport: Math.round(transportTotal),
      energy: Math.round(energyTotal),
      food: Math.round(foodTotal),
      shopping: Math.round(shoppingTotal),
      waste: Math.round(wasteTotal)
    }
  };
}

// ============================================================================
// SECTION 4: NATIVE KARNATAKA TREE EQUIVALENT CONVERTER
// ============================================================================
/**
 * FUNCTION: getTreeEquivalents
 * PURPOSE: Translates carbon savings into equivalent number of native mature trees
 *          (Neem, Gulmohar, Honge/Pongamia absorb approx. 21.0 kg CO2/year).
 * PARAMETERS:
 *   - kgCO2 (number): Carbon kilograms saved or avoided.
 * RETURNS: (string) Tree equivalent count formatted to 1 decimal place.
 */
export function getTreeEquivalents(kgCO2) {
  return (kgCO2 / 21.0).toFixed(1);
}

// ============================================================================
// SECTION 5: CAMPUS BENCHMARK COMPARISON ENGINE
// ============================================================================
/**
 * FUNCTION: getStudentBenchmarkComparison
 * PURPOSE: Evaluates user footprint against the BMSCE student body average
 *          benchmark of 1,750 kg CO2e / year.
 * PARAMETERS:
 *   - totalAnnualKg (number): Student's total computed annual footprint.
 * RETURNS: (object) Benchmark delta, percentage difference, and status.
 */
export function getStudentBenchmarkComparison(totalAnnualKg) {
  const bmsceStudentAvg = 1750;
  const diff = totalAnnualKg - bmsceStudentAvg;
  const percentDiff = Math.round((Math.abs(diff) / bmsceStudentAvg) * 100);
  return {
    collegeAvg: bmsceStudentAvg,
    isLower: diff < 0,
    percentDiff,
    diffKg: Math.abs(diff)
  };
}
