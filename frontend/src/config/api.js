/**
 * Single centralized API Base URL configuration.
 * Change VITE_API_BASE_URL inside frontend/.env when switching environments.
 */
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');
