import { success } from '../utils/apiResponse.js';
import * as expenseService from '../services/expenseService.js';

export async function createExpense(req, res) {
  const expense = await expenseService.createExpense(req.user.id, req.body);
  success(res, { expense }, 201);
}

export async function listExpenses(req, res) {
  const result = await expenseService.listExpenses(req.user.id, res.locals.query);
  success(res, result);
}