
import { AppError } from '../utils/AppError.js';

// Middleware factory for validating request bodies against a schema
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    // Pass the first validation error to the centralized error handler
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join('.');
      const message = field ? `${field}: ${issue.message}` : issue.message;
      return next(new AppError(400, 'VALIDATION_ERROR', message));
    }

    // Replace the request body with the validated data
    req.body = result.data;
    next();
  };
}
