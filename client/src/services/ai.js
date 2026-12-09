import { request } from './api.js';

export const getAiAdvice = (month) =>
  request('/ai/advice', { method: 'POST', body: { month } });

export async function getMonthlySummary(month) {
  try {
    return await request(`/ai/summary/${month}`);
  } catch (err) {
    if (err.status === 404) return { summary: null };
    throw err;
  }
}

export const generateMonthlySummary = (month, { force = false } = {}) =>
  request('/ai/summary', { method: 'POST', body: { month, force } });
