import { API_BASE_URL } from '../config/api.js';
import { clearAuthSession, getToken } from '../utils/storage.js';

export class ApiError extends Error {
  constructor(status, message, errors = {}, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors || {};
    this.isNetworkError = isNetworkError;
  }
}

/**
 * Centralized fetch wrapper for all FlipPlay Laravel API calls.
 * - Attaches Accept: application/json
 * - Attaches Authorization: Bearer <token> when auth is enabled
 * - Leaves Content-Type unset for FormData so the browser sets the multipart boundary
 * - Clears localStorage session on HTTP 401 for authenticated requests
 */
export async function apiRequest(
  path,
  { method = 'GET', body = null, auth = false, onUnauthorized = null } = {}
) {
  const headers = {
    Accept: 'application/json',
  };

  let sentToken = false;
  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      sentToken = true;
    }
  }

  let fetchBody = undefined;
  if (body instanceof FormData) {
    // Do NOT set Content-Type manually for FormData.
    fetchBody = body;
  } else if (body !== null && body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: fetchBody,
    });
  } catch {
    throw new ApiError(
      0,
      'Gagal terhubung ke server API. Pastikan backend Laravel berjalan dan konfigurasi CORS sudah benar.',
      {},
      true
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (response.status === 401 && auth && sentToken) {
    clearAuthSession();
    if (typeof onUnauthorized === 'function') {
      onUnauthorized();
    }
  }

  if (!response.ok) {
    const fallbackMessage =
      response.status === 401
        ? 'Sesi tidak valid atau belum login. Silakan login kembali.'
        : response.status === 403
          ? 'Akses ditolak. Anda tidak memiliki izin untuk fitur ini.'
          : response.status === 404
            ? 'Data tidak ditemukan.'
            : response.status === 422
              ? 'Validasi gagal. Periksa kembali isian formulir.'
              : `Terjadi kesalahan pada server (HTTP ${response.status}).`;

    throw new ApiError(
      response.status,
      data?.message || fallbackMessage,
      data?.errors || {}
    );
  }

  return data;
}
