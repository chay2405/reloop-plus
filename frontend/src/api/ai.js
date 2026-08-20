import { request } from './client.js';

export async function getRecommendation(itemInput) {
  return request('/ai/recommend', {
    method: 'POST',
    body: JSON.stringify(itemInput)
  });
}
