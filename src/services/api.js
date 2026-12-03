/**
 * ============================================================================
 * FILE: src/services/api.js
 * MODULE: Centralized HTTP Network Client Wrapper
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This file wraps the native browser Fetch API to communicate with the Express
 *   backend. It automatically enforces `credentials: 'include'` so that HttpOnly
 *   session cookies (`ecosphere_token`) are transmitted on cross-origin requests
 *   between `localhost:5173` (Vite) and `localhost:5000` (Node API).
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - API_BASE: Backend REST endpoint prefix ('http://localhost:5000/api/v1')
 *   - request(): Base async request handler with centralized JSON error parsing
 *   - api.auth: Login, Register, Logout, Me session endpoints
 *   - api.activities: CRUD operations for student carbon activities
 *   - api.onboarding: Get and Save endpoints for student lifestyle baseline
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To change backend port or base URL -> Edit API_BASE (line 30).
 *   - To add new backend endpoints (e.g. goals, analytics) -> Add methods inside api object (around line 50).
 * ============================================================================
 */

// ============================================================================
// CONFIGURATION: BACKEND API ROOT URL (ENV-DRIVEN FOR VERCEL PRODUCTION)
// ============================================================================
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
export const API_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '');

const TOKEN_STORAGE_KEY = 'ecosphere_jwt_token';

function getStoredToken() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

function setStoredToken(token) {
  try {
    if (typeof localStorage === 'undefined') return;
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

// ============================================================================
// BASE REQUEST DISPATCHER (FETCH WRAPPER)
// ============================================================================
async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = getStoredToken();
  const config = {
    ...options,
    credentials: 'include', // Send HttpOnly cookies when allowed; Bearer header handles cross-site Vercel -> Render
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

    // Handle non-2xx HTTP responses
    if (!res.ok) {
      const errorMsg = data?.error?.message || data?.message || `Request failed with status ${res.status}`;
      const err = new Error(errorMsg);
      err.status = res.status;
      err.code = data?.error?.code;
      err.details = data?.error?.details;
      throw err;
    }

    return data;
  } catch (err) {
    console.error(`API Error [${endpoint}]:`, err.message);
    throw err;
  }
}

// ============================================================================
// EXPORT: API SERVICE MODULES (AUTH, ACTIVITIES, ONBOARDING)
// ============================================================================
export const api = {

  // --- SUBMODULE 1: AUTHENTICATION SERVICES ---
  auth: {
    login: async (email, password) => {
      const res = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (res?.token) setStoredToken(res.token);
      return res;
    },
    register: async (userData) => {
      const res = await request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      if (res?.token) setStoredToken(res.token);
      return res;
    },
    logout: async () => {
      try {
        return await request('/auth/logout', { method: 'POST' });
      } finally {
        setStoredToken(null);
      }
    },
    me: () => request('/auth/me', {
      method: 'GET'
    })
  },

  // --- SUBMODULE 2: CARBON ACTIVITIES SERVICES ---
  activities: {
    getAll: () => request('/activities', {
      method: 'GET'
    }),
    create: (activityData) => request('/activities', {
      method: 'POST',
      body: JSON.stringify(activityData)
    }),
    update: (id, activityData) => request(`/activities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(activityData)
    }),
    delete: (id) => request(`/activities/${id}`, {
      method: 'DELETE'
    })
  },

  // --- SUBMODULE 3: ONBOARDING BASELINE SERVICES ---
  onboarding: {
    get: () => request('/onboarding', {
      method: 'GET'
    }),
    save: (profileData) => request('/onboarding', {
      method: 'POST',
      body: JSON.stringify(profileData)
    })
  },

  // --- SUBMODULE 4: SUSTAINABILITY GOALS SERVICES ---
  goals: {
    getAll: () => request('/goals', {
      method: 'GET'
    }),
    create: (goalData) => request('/goals', {
      method: 'POST',
      body: JSON.stringify(goalData)
    }),
    incrementProgress: (id, increment = 1) => request(`/goals/${id}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ increment })
    }),
    delete: (id) => request(`/goals/${id}`, {
      method: 'DELETE'
    })
  },

  // --- SUBMODULE 5: SQL ANALYTICS & AGGREGATIONS ---
  analytics: {
    getSummary: () => request('/analytics/summary', {
      method: 'GET'
    })
  },

  // --- SUBMODULE 6: AUTOMATED CAMPUS BADGES ---
  badges: {
    getAll: () => request('/badges', {
      method: 'GET'
    }),
    evaluate: () => request('/badges/evaluate', {
      method: 'POST'
    })
  },

  // --- SUBMODULE 7: PERSISTENT CLIMATE RECOMMENDATIONS & AI COACH ---
  recommendations: {
    getAll: () => request('/recommendations', {
      method: 'GET'
    }),
    updateStatus: (id, status) => request(`/recommendations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
    askCoach: (query) => request('/recommendations/chat', {
      method: 'POST',
      body: JSON.stringify({ query })
    })
  }
};

export default api;
