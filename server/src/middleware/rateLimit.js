import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Login and signup: only FAILED attempts count, so normal users are never blocked.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,

  // Pass a rate limit error to the global error handler.
  handler: (req, res, next) =>
    next(new AppError(429, 'RATE_LIMITED', 'Too many attempts. Please try again in 15 minutes.')),
});

// Expenses that need the AI to pick a category: limited per user, not per IP.
// Requests that already include a category cost nothing, so they are not counted.
export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.aiRateLimitPerHour,

  // Track AI requests separately for each logged-in user.
  keyGenerator: (req) => String(req.user.id),

  // Skip requests where the user has already provided a category.
  skip: (req) => Boolean(req.body.categoryId),
  standardHeaders: 'draft-7',
  legacyHeaders: false,

  // Pass a rate limit error to the global error handler.
  handler: (req, res, next) =>
    next(
      new AppError(
        429,
        'RATE_LIMITED',
        'AI category limit reached for this hour. Choose a category yourself or try again later.',
      ),
    ),
});

// AI advice and summary generation: limited per user per hour to protect the API bill.
export const aiInsightsLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.aiRateLimitPerHour,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: 'draft-7',
  legacyHeaders: false,

  handler: (req, res, next) =>
    next(
      new AppError(
        429,
        'RATE_LIMITED',
        'AI insights limit reached for this hour. Please try again later.',
      ),
    ),
});