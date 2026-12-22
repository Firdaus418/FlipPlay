import { apiRequest } from './http.js';

export async function getPublicMedia(filters = {}) {
  const params = new URLSearchParams();

  if (filters.search) params.set('search', filters.search.trim());
  if (filters.media_type) params.set('media_type', filters.media_type);
  if (filters.genre) params.set('genre', filters.genre.trim());
  if (filters.available !== undefined && filters.available !== '') {
    params.set('available', filters.available);
  }

  const query = params.toString();
  const result = await apiRequest(`/media${query ? `?${query}` : ''}`);
  return result?.data || [];
}

export async function getMediaDetail(id) {
  const result = await apiRequest(`/media/${encodeURIComponent(id)}`);
  return result?.data || null;
}
