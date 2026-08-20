import { request } from './client.js';

export async function createItem(itemData) {
  return request('/items', {
    method: 'POST',
    body: JSON.stringify(itemData)
  });
}
