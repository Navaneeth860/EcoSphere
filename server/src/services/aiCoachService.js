/**
 * ============================================================================
 * FILE: server/src/services/aiCoachService.js
 * MODULE: Google Gemini 2.5 Flash AI Sustainability Coach Service
 * ============================================================================
 *
 * DESCRIPTION:
 *   Wraps the Google Gemini REST API (`gemini-2.5-flash`) using Node's native
 *   fetch. Injects EcoSphere's Indian emission standards (CEA Southern Grid,
 *   India GHG Program, BMRCL Namma Metro) and the student's live Supabase
 *   SQL telemetry into the system prompt, returning structured JSON.
 *
 * WHAT IS INSIDE THIS FILE:
 *   - buildSystemPrompt(): Builds Bengaluru/BMSCE + live telemetry context
 *   - askGeminiCoach(): Calls Gemini 2.5 Flash and returns { answer, estimatedSavings, tags }
 *
 * WHERE TO EDIT IN THIS FILE:
 *   - To switch Gemini model -> Edit GEMINI_MODEL constant
 *   - To adjust emission factor facts in prompt -> Edit buildSystemPrompt()
 * ============================================================================
 */

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest'
];

let cachedGeminiHealth = null;
let cachedGeminiCheckedAt = 0;
const GEMINI_HEALTH_TTL_MS = 60_000;

export async function checkGeminiHealth(forceRefresh = false) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      connected: false,
      configured: false,
      model: null,
      reason: 'GEMINI_API_KEY is not set in server/.env'
    };
  }

  const now = Date.now();
  if (!forceRefresh && cachedGeminiHealth && now - cachedGeminiCheckedAt < GEMINI_HEALTH_TTL_MS) {
    return cachedGeminiHealth;
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}&pageSize=1`,
      { method: 'GET', signal: AbortSignal.timeout(4000) }
    );

    if (res.ok) {
      cachedGeminiHealth = {
        connected: true,
        configured: true,
        model: GEMINI_MODELS[0],
        reason: 'Gemini API key verified'
      };
    } else {
      cachedGeminiHealth = {
        connected: false,
        configured: true,
        model: GEMINI_MODELS[0],
        reason: `Gemini API returned HTTP ${res.status}`
      };
    }
  } catch (err) {
    cachedGeminiHealth = {
      connected: false,
      configured: true,
      model: GEMINI_MODELS[0],
      reason: err?.message || 'Unable to reach Gemini API'
    };
  }

  cachedGeminiCheckedAt = now;
  return cachedGeminiHealth;
}

// ============================================================================
// HELPER: BUILD TELEMETRY-GROUNDED SYSTEM PROMPT
// ============================================================================
function buildSystemPrompt(telemetry) {
  const {
    baselineKg = 1750,
    loggedActivities = 0,
    trackedCo2Kg = 0,
    categoryTotals = {}
  } = telemetry || {};

  return `You are the EcoSphere AI Sustainability Coach for college students at BMS College of Engineering (BMSCE), Basavanagudi, Bengaluru, India.
Ground every calculation and tip in official Indian standards:
- Namma Metro (BMRCL CDM): 0.0125 kg CO2/passenger-km (National College / South End Circle Green Line)
- BMTC City Bus: 0.015161 kg CO2/passenger-km
- Petrol Scooter (Honda Activa <110cc): 0.0368 kg CO2/km
- BESCOM / CEA Southern Regional Grid: 0.708 kg CO2/kWh
- South Indian Canteen Veg Meal: ~1.7 kg CO2e/day vs ~4.6 kg/day frequent non-veg/delivery
- Basavanagudi Gujri (Kabadiwala) paper recycling: 0.05 kg CO2e/kg vs 0.60 kg landfill
- Native Honge/Neem tree sequestration: 21.0 kg CO2/year

Live Student Telemetry from Supabase:
- Annual Baseline Footprint: ${baselineKg} kg CO2e/year (BMSCE student avg is 1,750 kg/year)
- Logged Activities Count: ${loggedActivities}
- Tracked Activity Emissions: ${trackedCo2Kg} kg CO2e
- Category Breakdown (kg): ${JSON.stringify(categoryTotals)}

Respond concisely (max 4-5 sentences or bullet points), reference the student's actual numbers when relevant, and return STRICT JSON with keys:
- "answer": string (helpful, actionable advice)
- "estimatedSavings": string (e.g., "135 kg CO2e/year")
- "tags": array of 2-3 short strings (e.g., ["Namma Metro", "BMSCE", "Gemini AI"])`;
}

// ============================================================================
// SERVICE: CALL GEMINI FLASH WITH STRUCTURED JSON OUTPUT & MODEL FALLBACK
// ============================================================================
export async function askGeminiCoach(query, telemetry, apiKeyOverride) {
  const apiKey = apiKeyOverride !== undefined ? apiKeyOverride : process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }

  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const response = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey.trim())}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: buildSystemPrompt(telemetry) }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: query }]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 450,
            responseMimeType: 'application/json'
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        console.warn(`⚠️ Gemini (${model}) HTTP ${response.status}:`, errText.slice(0, 160));
        continue;
      }

      const payload = await response.json();
      const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const parsed = JSON.parse(rawText);
      if (!parsed?.answer) continue;

      return {
        model,
        answer: String(parsed.answer).trim(),
        estimatedSavings: String(parsed.estimatedSavings || '100+ kg CO2e/year'),
        tags: Array.isArray(parsed.tags) && parsed.tags.length > 0
          ? parsed.tags.slice(0, 4).map(String)
          : ['Gemini AI', 'BMSCE Bengaluru']
      };
    } catch (err) {
      console.warn(`⚠️ Gemini (${model}) error:`, err.message);
    }
  }

  return null;
}
