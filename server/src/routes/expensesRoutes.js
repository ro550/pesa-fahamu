import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createExpenseSchema, listExpensesSchema } from '../schemas/expenseSchemas.js';
import { createExpense, listExpenses } from '../controllers/expensesController.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listExpensesSchema, 'query'), listExpenses);
router.post('/', validate(createExpenseSchema), createExpense);

export default router;