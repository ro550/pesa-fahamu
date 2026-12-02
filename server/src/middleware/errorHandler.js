
import { AppError } from '../utils/AppError.js';
import { failure } from '../utils/apiResponse.js';

// Handle requests to routes that do not exist
export function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

// Centralized error-handling middleware for API responses
export function errorHandler(err, req, res, next) {
  // Handle malformed JSON in incoming request bodies
  if (err.type === 'entity.parse.failed') {
    return failure(res, 400, 'VALIDATION_ERROR', 'Request body is not valid JSON');
  }

  // Return the status, code and message for known application errors
  if (err instanceof AppError) {
    return failure(res, err.status, err.code, err.message);
  }

  // Log unexpected errors and return a generic server error
  console.error(err);
  return failure(res, 500, 'INTERNAL_ERROR', 'Something went wrong');
}
