import { request } from './client.js';

export async function getRepairRequests(params = {}) {
  const query = new URLSearchParams(params).toString();
  return request(`/repair/requests?${query}`);
}

export async function getAvailableRepairJobs() {
  return request('/repair/requests/available');
}

export async function createRepairRequest(data) {
  return request('/repair/requests', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

export async function acceptRepairRequest(id) {
  return request(`/repair/requests/${id}/accept`, {
    method: 'POST'
  });
}

export async function updateRepairStatus(id, status) {
  return request(`/repair/requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}
