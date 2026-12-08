import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { monthQuerySchema, trendQuerySchema } from '../schemas/analyticsSchemas.js';
import { getBreakdown, getTrend, getForecast } from '../controllers/analyticsController.js';

const router = Router();

router.use(requireAuth);

router.get('/breakdown', validate(monthQuerySchema, 'query'), getBreakdown);
router.get('/trend', validate(trendQuerySchema, 'query'), getTrend);
router.get('/forecast', validate(monthQuerySchema, 'query'), getForecast);

export default router;