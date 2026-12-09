import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { monthQuerySchema } from '../schemas/analyticsSchemas.js';
import { setBudgetSchema, budgetIdSchema } from '../schemas/budgetSchemas.js';
import { listBudgets, setBudget, deleteBudget } from '../controllers/budgetsController.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(monthQuerySchema, 'query'), listBudgets);
router.put('/', validate(setBudgetSchema), setBudget);
router.delete('/:id', validate(budgetIdSchema, 'params'), deleteBudget);

export default router;