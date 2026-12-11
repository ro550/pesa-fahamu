import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { success } from './utils/apiResponse.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import categoriesRoutes from './routes/categoriesRoutes.js';
import authRoutes from './routes/authRoutes.js';
import expensesRoutes from './routes/expensesRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import budgetsRoutes from './routes/budgetsRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientUrl }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  success(res, { status: 'ok' });
});

app.use('/api/categories', categoriesRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/budgets', budgetsRoutes);
app.use('/api/ai', aiRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;