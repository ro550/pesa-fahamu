// Custom error class for handling application-specific errors
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);

    // Store the HTTP status code and application error code
    this.status = status;
    this.code = code;
  }
}
 