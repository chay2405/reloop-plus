import { request } from './client.js';

export async function getActivityHistory() {
  return request('/activity');
}

export async function getTransactions() {
  return request('/transactions');
}

export async function getHistoryTimeline() {
  return request('/user/history');
}
