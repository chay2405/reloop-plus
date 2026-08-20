import { request } from './client.js';

export async function getWorkers(type) {
  const query = type ? `?type=${type}` : '';
  return request(`/workers${query}`);
}
