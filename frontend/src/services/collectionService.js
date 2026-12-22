import { apiRequest } from './http.js';

export async function getUserCollection(userId) {
  const result = await apiRequest(`/users/${encodeURIComponent(userId)}/collection`, {
    method: 'GET',
    auth: true,
  });
  return result?.data || null;
}

export async function addToCollection(userId, mediaId) {
  return apiRequest(`/users/${encodeURIComponent(userId)}/collection`, {
    method: 'POST',
    auth: true,
    body: { media_id: Number(mediaId) },
  });
}

export async function removeFromCollection(userId, mediaId) {
  return apiRequest(
    `/users/${encodeURIComponent(userId)}/collection/${encodeURIComponent(mediaId)}`,
    {
      method: 'DELETE',
      auth: true,
    }
  );
}
