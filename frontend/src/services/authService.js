import { clearAuthSession, getToken, setAuthSession, setStoredUser } from '../utils/storage.js';
import { apiRequest } from './http.js';

export async function registerAccount(payload) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export async function loginAccount({ email, password }) {
  const result = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  });

  // FlipPlay AuthController::login() returns top-level { token, user, ... }
  if (result?.token) {
    setAuthSession(result.token, result.user || null);
  }

  return result;
}

export async function fetchProfile() {
  const result = await apiRequest('/auth/me', {
    method: 'GET',
    auth: true,
  });
  return result?.user || null;
}

/**
 * Verify JWT token against the backend so UI role always matches server state.
 * Clears stale token automatically if server returns 401.
 */
export async function syncSession() {
  if (!getToken()) {
    return null;
  }

  try {
    const user = await fetchProfile();
    setStoredUser(user);
    return user;
  } catch (error) {
    if (error.status === 401) {
      clearAuthSession();
      return null;
    }
    throw error;
  }
}

/**
 * Invalidate JWT on the server first, then always remove localStorage token.
 */
export async function logoutAccount() {
  try {
    if (getToken()) {
      await apiRequest('/auth/logout', {
        method: 'POST',
        auth: true,
      });
    }
  } finally {
    clearAuthSession();
  }
}
