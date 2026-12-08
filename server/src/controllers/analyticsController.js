import { success } from '../utils/apiResponse.js';
import * as analyticsService from '../services/analyticsService.js';

export async function getBreakdown(req, res) {
  const result = await analyticsService.getBreakdown(req.user.id, res.locals.query.month);
  success(res, result);
}

export async function getTrend(req, res) {
  const result = await analyticsService.getTrend(req.user.id, res.locals.query.months);
  success(res, result);
}

export async function getForecast(req, res) {
  const result = await analyticsService.getForecast(req.user.id, res.locals.query.month);
  success(res, result);
}