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

export async function getExpense(req, res) {
  const expense = await expenseService.getExpense(req.user.id, res.locals.params.id);
  success(res, { expense });
}

export async function updateExpense(req, res) {
  const expense = await expenseService.updateExpense(
    req.user.id,
    res.locals.params.id,
    req.body,
  );
  success(res, { expense });
}

export async function deleteExpense(req, res) {
  await expenseService.deleteExpense(req.user.id, res.locals.params.id);
  success(res, { id: res.locals.params.id });
}