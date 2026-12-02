import 'dotenv/config';

const required = ["CLIENT_URL", "DATABASE_URL"];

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
};
