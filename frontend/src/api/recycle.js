import { request } from './client.js';

export async function getRecycleRequests(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/recycle/requests?${query}`);
}

export async function getAvailableRecycleJobs() {
  return request('/recycle/requests/available');
}

export async function createRecycleRequest(data) {
  return request('/recycle/requests', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function acceptRecycleRequest(id) {
  return request(`/recycle/requests/${id}/accept`, {
    method: 'POST'
  });
}

export async function updateRecycleStatus(id, status) {
  return request(`/recycle/requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}
