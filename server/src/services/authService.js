
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Generate a signed JWT containing the authenticated user's ID
function signToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

// Register a new user and return their account details with an authentication token
export async function signup({ email, name, password }) {
  // Hash the password before storing it in the database
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    // Create the user and return only the required account fields
    const user = await prisma.user.create({
      data: { email, name, passwordHash },
      select: { id: true, email: true, name: true },
    });

    // Generate an authentication token for the newly registered user
    return { token: signToken(user.id), user };
  } catch (err) {
    // Handle duplicate email errors returned by Prisma
    if (err.code === 'P2002') {
      throw new AppError(409, 'CONFLICT', 'Email already registered');
    }

    // Pass unexpected errors to the centralized error handler
    throw err;
  }
}
