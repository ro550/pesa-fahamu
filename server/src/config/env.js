import 'dotenv/config';

const required = ["CLIENT_URL", "DATABASE_URL", "JWT_SECRET", "ANTHROPIC_API_KEY"];

// Identify required environment variables that have not been configured
const missing = required.filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

// Centralize application configuration with default values
export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  aiModelFast: process.env.AI_MODEL_FAST || 'claude-haiku-4-5',
  aiRateLimitPerHour: Number(process.env.AI_RATE_LIMIT_PER_HOUR) || 30
};
