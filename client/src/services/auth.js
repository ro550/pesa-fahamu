import { request } from './api.js';

export const signup = (details) => request('/auth/signup', { method: 'POST', body: details, auth: false });

export const login = (credentials) => request('/auth/login', { method: 'POST', body: credentials, auth: false });

export const getMe = () => request('/auth/me');