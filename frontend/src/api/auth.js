import { request } from './client.js';

export async function login(email, password) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
}

export async function register(data) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data)
  });
}
