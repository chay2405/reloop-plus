const API_BASE = '/api';

export async function request(url, options = {}) {
  const storedUser = localStorage.getItem('reloop_user');
  let token = null;
  if (storedUser) {
    try {
      token = JSON.parse(storedUser)?.token;
    } catch (_) {}
  }

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers
  });

  if (res.status === 401) {
    localStorage.removeItem('reloop_user');
    window.location.href = '/login';
    throw new Error('Session expired or invalid token. Please log in again.');
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    throw new Error('Server returned invalid response structure.');
  }

  if (!res.ok || data.success === false) {
    throw new Error(data.message || 'API request failed.');
  }

  return data.data;
}
