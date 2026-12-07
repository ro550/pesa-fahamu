import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createExpenseSchema, updateExpenseSchema, listExpensesSchema, expenseIdSchema } from '../schemas/expenseSchemas.js';
import { createExpense, listExpenses, getExpense, updateExpense, deleteExpense } from '../controllers/expensesController.js';
import { aiLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listExpensesSchema, 'query'), listExpenses);
router.post('/', validate(createExpenseSchema), aiLimiter, createExpense);

router.get('/:id', validate(expenseIdSchema, 'params'), getExpense);
router.patch('/:id', validate(expenseIdSchema, 'params'), validate(updateExpenseSchema), updateExpense);
router.delete('/:id', validate(expenseIdSchema, 'params'), deleteExpense);

export default router;