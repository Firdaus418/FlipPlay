import { apiRequest } from './http.js';

export async function getQuizScore() {
  const result = await apiRequest('/quiz/score', {
    method: 'GET',
    auth: true,
  });
  return result?.data || { score: 0, correct_count: 0, wrong_count: 0, answered_count: 0 };
}

export async function generateQuizQuestion() {
  const result = await apiRequest('/quiz/questions', {
    method: 'POST',
    auth: true,
  });
  return result?.data || null;
}

export async function answerQuizQuestion(questionId, mediaId) {
  return apiRequest(`/quiz/questions/${encodeURIComponent(questionId)}/answer`, {
    method: 'POST',
    auth: true,
    body: { media_id: Number(mediaId) },
  });
}
