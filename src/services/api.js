const API_BASE = 'http://localhost:5000/api/v1';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    ...options,
    credentials: 'include', // Automatically send and receive HttpOnly cookies
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));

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

export const api = {
  auth: {
    login: (email, password) => request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
    register: (userData) => request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    }),
    logout: () => request('/auth/logout', {
      method: 'POST'
    }),
    me: () => request('/auth/me', {
      method: 'GET'
    })
  },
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
  onboarding: {
    get: () => request('/onboarding', {
      method: 'GET'
    }),
    save: (profileData) => request('/onboarding', {
      method: 'POST',
      body: JSON.stringify(profileData)
    })
  }
};

export default api;

