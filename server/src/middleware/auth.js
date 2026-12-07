
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { AppError } from '../utils/AppError.js';

// Middleware to verify JWT authentication and identify the requesting user
export async function requireAuth(req, res, next) {
  // Extract the Authorization header from the incoming request
  const header = req.headers.authorization;

  // Ensure the request contains a correctly formatted Bearer token
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing or malformed Authorization header');
  }

  // Extract the JWT from the Bearer authorization scheme
  const token = header.slice(7);

  let payload;
  try {
    // Verify the token's signature and restrict accepted signing algorithms
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  // Confirm the user still exists and retrieve only necessary account fields
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, email: true, name: true },
  });

  // Reject requests associated with deleted or nonexistent accounts
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User no longer exists');
  }

  // Attach the authenticated user to the request for downstream handlers
  req.user = user;
  next();
}
