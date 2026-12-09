import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { aiInsightsLimiter } from '../middleware/rateLimit.js';
import { adviceBodySchema, summaryBodySchema, summaryParamsSchema } from '../schemas/aiSchemas.js';
import { generateSummary, getAdvice, getSummary } from '../controllers/aiController.js';

const router = Router();

router.use(requireAuth);

router.post('/advice', validate(adviceBodySchema), aiInsightsLimiter, getAdvice);
router.post('/summary', validate(summaryBodySchema), aiInsightsLimiter, generateSummary);
router.get('/summary/:month', validate(summaryParamsSchema, 'params'), getSummary);

export default router;
