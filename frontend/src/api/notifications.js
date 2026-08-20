import { request } from './client.js';

export async function getNotifications() {
  return request('/notifications');
}

export async function markNotificationAsRead(id) {
  return request(`/notifications/${id}/read`, {
    method: 'PATCH'
  });
}
