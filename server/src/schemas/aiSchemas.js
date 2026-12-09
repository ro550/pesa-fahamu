import { z } from 'zod';
import { currentMonth } from '../utils/dates.js';

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be in YYYY-MM format');

export const adviceBodySchema = z.preprocess(
  (val) => val ?? {},
  z.object({
    month: monthSchema.default(() => currentMonth()),
  }),
);

export const summaryBodySchema = z.preprocess(
  (val) => val ?? {},
  z.object({
    month: monthSchema.default(() => currentMonth()),
    force: z.boolean().optional().default(false),
  }),
);

export const summaryParamsSchema = z.object({
  month: monthSchema,
});
