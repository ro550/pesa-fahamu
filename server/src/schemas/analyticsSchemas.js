import { z } from 'zod';
import { currentMonth } from '../utils/dates.js';

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be in YYYY-MM format');

export const monthQuerySchema = z.object({
  month: monthSchema.default(() => currentMonth()),
});

export const trendQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(12).default(6),
});