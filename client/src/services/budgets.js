import { request } from './api.js';

export const listBudgets = (month) => request(`/budgets?month=${month}`);

export const setBudget = (budget) => request('/budgets', { method: 'PUT', body: budget });

export const deleteBudget = (id) => request(`/budgets/${id}`, { method: 'DELETE' });