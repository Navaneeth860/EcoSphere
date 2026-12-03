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

const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b'
];

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest'
];

function cleanKey(raw) {
  return raw ? String(raw).trim().replace(/^['"]|['"]$/g, '') : '';
}

let cachedGeminiHealth = null;
let cachedGeminiCheckedAt = 0;
const GEMINI_HEALTH_TTL_MS = 60_000;

export async function checkGeminiHealth(forceRefresh = false) {
  const groqKey = cleanKey(process.env.GROQ_API_KEY);
  const geminiKey = cleanKey(process.env.GEMINI_API_KEY);

  if (!groqKey && !geminiKey) {
    return {
      connected: false,
      configured: false,
      model: null,
      reason: 'GROQ_API_KEY is not set in server/.env'
    };
  }

  const now = Date.now();
  if (!forceRefresh && cachedGeminiHealth && now - cachedGeminiCheckedAt < GEMINI_HEALTH_TTL_MS) {
    return cachedGeminiHealth;
  }

  if (groqKey) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        method: 'GET',
        headers: { Authorization: `Bearer ${groqKey}` },
        signal: AbortSignal.timeout(4000)
      });

      if (res.ok) {
        cachedGeminiHealth = {
          connected: true,
          configured: true,
          model: GROQ_MODELS[0],
          reason: 'Groq API key verified'
        };
      } else {
        cachedGeminiHealth = {
          connected: false,
          configured: true,
          model: GROQ_MODELS[0],
          reason: `Groq API returned HTTP ${res.status}`
        };
      }
    } catch (err) {
      cachedGeminiHealth = {
        connected: false,
        configured: true,
        model: GROQ_MODELS[0],
        reason: err?.message || 'Unable to reach Groq API'
      };
    }

    cachedGeminiCheckedAt = now;
    return cachedGeminiHealth;
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}&pageSize=1`,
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
    baselineKg = 1620,
    loggedActivities = 0,
    trackedCo2Kg = 0,
    categoryTotals = {}
  } = telemetry || {};

  return `You are the EcoSphere AI Sustainability Coach for college students in Bengaluru, India (Day Scholars & Hostelite/PG students).
Ground every calculation and tip in official Indian standards across the 3 core measurable categories (Transport, Electricity, Food):
- Namma Metro (BMRCL CDM): 0.0125 kg CO2/passenger-km
- BMTC City Bus: 0.015161 kg CO2/passenger-km
- Petrol Scooter (Honda Activa <110cc): 0.0368 kg CO2/km
- BESCOM / CEA Southern Regional Grid: 0.708 kg CO2/kWh (Rooftop Solar: 0.045 kg CO2/kWh)
- South Indian Vegetarian Meal: ~1.7 kg CO2e/day vs ~4.6 kg/day frequent non-veg/delivery
- Native Honge/Neem tree sequestration: 21.0 kg CO2/year

Live Student Telemetry from Supabase:
- Annual Baseline Footprint: ${baselineKg} kg CO2e/year (Bengaluru student avg across Transport, Electricity & Food is 1,620 kg/year)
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
function parseCoachJson(rawText, model, defaultTag) {
  if (!rawText) return null;
  const parsed = JSON.parse(rawText);
  if (!parsed?.answer) return null;

  return {
    model,
    answer: String(parsed.answer).trim(),
    estimatedSavings: String(parsed.estimatedSavings || '100+ kg CO2e/year'),
    tags: Array.isArray(parsed.tags) && parsed.tags.length > 0
      ? parsed.tags.slice(0, 4).map(String)
      : [defaultTag, 'BMSCE Bengaluru']
  };
}

export async function askGeminiCoach(query, telemetry, apiKeyOverride) {
  const overrideKey = apiKeyOverride !== undefined ? cleanKey(apiKeyOverride) : null;
  const groqKey = overrideKey !== null
    ? (overrideKey.startsWith('gsk_') ? overrideKey : '')
    : cleanKey(process.env.GROQ_API_KEY);

  if (groqKey) {
    for (const model of GROQ_MODELS) {
      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`
          },
          signal: AbortSignal.timeout(20000),
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: buildSystemPrompt(telemetry) },
              { role: 'user', content: query }
            ],
            temperature: 0.4,
            max_tokens: 450,
            response_format: { type: 'json_object' }
          })
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => '');
          console.warn(`⚠️ Groq (${model}) HTTP ${response.status}:`, errText.slice(0, 160));
          continue;
        }

        const payload = await response.json();
        const rawText = payload?.choices?.[0]?.message?.content;
        const result = parseCoachJson(rawText, model, 'Groq AI');
        if (result) return result;
      } catch (err) {
        console.warn(`⚠️ Groq (${model}) error:`, err.message);
      }
    }
    return null;
  }

  const apiKey = overrideKey !== null ? overrideKey : cleanKey(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return null;
  }

  for (const model of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const response = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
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
      const result = parseCoachJson(rawText, model, 'Gemini AI');
      if (result) return result;
    } catch (err) {
      console.warn(`⚠️ Gemini (${model}) error:`, err.message);
    }
  }

  return null;
}
