
import { z } from 'zod';

// Define validation rules for user signup data
export const signupSchema = z.object({
  // Validate email format and normalize it before processing
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),

  // Ensure the name is not empty and does not exceed 100 characters
  name: z.string().trim().min(1, 'Name is required').max(100),

  // Enforce password length requirements
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
