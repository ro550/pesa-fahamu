
import { success } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';

// Handle user signup and return the created account details
export async function signup(req, res) {
  const result = await authService.signup(req.body);

  success(res, result, 201);
}

export async function login(req, res) {
  const result = await authService.login(req.body);
  success(res, result);
}

export function getMe(req, res) {
  success(res, { user: req.user });
}
