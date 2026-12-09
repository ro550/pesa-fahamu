import { z } from 'zod';

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be in YYYY-MM format');

export const setBudgetSchema = z.object({
  categoryId: z.number().int().positive(),
  month: monthSchema,
  limitKes: z.number().positive('limitKes must be greater than 0').max(100_000_000),
});

export const budgetIdSchema = z.object({
  id: z.coerce.number().int().positive('Invalid budget id'),
});