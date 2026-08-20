import { request } from './client.js';

export async function getMarketplace() {
  return request('/resale/marketplace');
}

export async function listResaleItem(listingData) {
  return request('/resale/items', {
    method: 'POST',
    body: JSON.stringify(listingData)
  });
}

export async function getMyItems() {
  return request('/resale/my-items');
}

export async function placeBid(bidData) {
  return request('/resale/bid', {
    method: 'POST',
    body: JSON.stringify(bidData)
  });
}

export async function acceptBid(itemId, bidId) {
  return request('/resale/accept-bid', {
    method: 'POST',
    body: JSON.stringify({ itemId, bidId })
  });
}

export async function rejectBid(itemId, bidId) {
  return request('/resale/reject-bid', {
    method: 'POST',
    body: JSON.stringify({ itemId, bidId })
  });
}

export async function getMyBids() {
  return request('/resale/my-bids');
}
