import { request } from './api.js';

export const getBreakdown = (month) => request(`/analytics/breakdown?month=${month}`);

export const getTrend = (months = 6) => request(`/analytics/trend?months=${months}`);

export const getForecast = (month) => request(`/analytics/forecast?month=${month}`);