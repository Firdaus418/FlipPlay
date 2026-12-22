import { apiRequest } from './http.js';

export async function getCreatorMedia(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search.trim());
  if (filters.media_type) params.set('media_type', filters.media_type);

  const query = params.toString();
  const result = await apiRequest(`/creator/media${query ? `?${query}` : ''}`, {
    method: 'GET',
    auth: true,
  });
  return result?.data || [];
}

export async function createCreatorMedia(formData) {
  return apiRequest('/creator/media', {
    method: 'POST',
    auth: true,
    body: formData,
  });
}

/**
 * Update media with optional cover file using Laravel method spoofing (POST + _method=PATCH).
 */
export async function updateCreatorMedia(id, formData) {
  formData.set('_method', 'PATCH');
  return apiRequest(`/creator/media/${encodeURIComponent(id)}`, {
    method: 'POST',
    auth: true,
    body: formData,
  });
}

export async function uploadMediaCover(id, formData) {
  return apiRequest(`/creator/media/${encodeURIComponent(id)}/cover`, {
    method: 'POST',
    auth: true,
    body: formData,
  });
}

export async function deleteCreatorMedia(id) {
  return apiRequest(`/creator/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true,
  });
}
