import { handleDemoRequest } from './demoApi.js';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
const TOKEN_KEY = 'pesa-fahamu-token';

// Get, save or remove the authentication token from localStorage.
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// "Try Live Demo" stores this instead of a real login token.
export const DEMO_TOKEN = 'demo';
export const isDemo = () => getToken() === DEMO_TOKEN;

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Every call to the backend goes through here: base URL, auth header and
// the standard { success, data } / { success, error } response format.
export async function request(path, { method = 'GET', body, auth = true } = {}) {
    // In demo mode nothing leaves the browser: the sample data answers instead of the server.
  if (isDemo()) return handleDemoRequest(path, { method, body });
  const headers = {};
  const token = getToken();

  // Add the appropriate headers for JSON requests and authenticated requests.
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    // Send the request to the backend.
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Handle network errors when the server cannot be reached.
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0, 'NETWORK_ERROR');
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    // An expired or invalid token: forget it and send the user to log in again.
    if (response.status === 401 && auth && token) {
      clearToken();
      window.location.assign('/login');
    }
    throw new ApiError(
      payload?.error?.message || 'Something went wrong. Please try again.',
      response.status,
      payload?.error?.code,
    );
  }

  return payload.data;
}