import { success } from '../utils/apiResponse.js';
import * as aiService from '../services/aiService.js';

export async function getAdvice(req, res) {
  const result = await aiService.getAdvice(req.user.id, req.body.month);
  success(res, result);
}

export async function generateSummary(req, res) {
  const result = await aiService.generateSummary(req.user.id, req.body.month, req.body.force);
  success(res, result);
}

export async function getSummary(req, res) {
  const result = await aiService.getSummary(req.user.id, res.locals.params.month);
  success(res, result);
}
