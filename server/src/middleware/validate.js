
import { AppError } from '../utils/AppError.js';

// Middleware factory for validating request data from a specified source
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    // Validate the selected request data against the provided schema
    const result = schema.safeParse(req[source]);

    // Forward the first validation error to the centralized error handler
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join('.');
      const message = field ? `${field}: ${issue.message}` : issue.message;
      return next(new AppError(400, 'VALIDATION_ERROR', message));
    }

    // Store validated data according to the request source
    if (source === 'body') {
      req.body = result.data;
    } else {
      // req.query is read-only in Express 5, so we keep the cleaned copy here.
      res.locals[source] = result.data;
    }
    next();
  };
}
