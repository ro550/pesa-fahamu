import { success } from '../utils/apiResponse.js';
import * as budgetService from '../services/budgetService.js';

export async function listBudgets(req, res) {
  const result = await budgetService.listBudgets(req.user.id, res.locals.query.month);
  success(res, result);
}

export async function setBudget(req, res) {
  const budget = await budgetService.setBudget(req.user.id, req.body);
  success(res, { budget });
}

export async function deleteBudget(req, res) {
  await budgetService.deleteBudget(req.user.id, res.locals.params.id);
  success(res, { deleted: true });
}