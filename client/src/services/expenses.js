import { request } from './api.js';

// List expenses with optional filtering and pagination parameters.
export function listExpenses(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  }
  const queryString = query.toString();
  return request(`/expenses${queryString ? `?${queryString}` : ''}`);
}

// Expense CRUD operations.
export const createExpense = (expense) => request('/expenses', { method: 'POST', body: expense });

export const updateExpense = (id, changes) => request(`/expenses/${id}`, { method: 'PATCH', body: changes });

export const deleteExpense = (id) => request(`/expenses/${id}`, { method: 'DELETE' });
