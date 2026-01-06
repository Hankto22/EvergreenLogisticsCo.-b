import { config } from 'dotenv';

config();

// Helper function to get required environment variable
const getRequiredEnv = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Required environment variable ${key} is not set`);
  }
  return value;
};

// Helper function to get optional environment variable with default
const getOptionalEnv = (key: string, defaultValue: string = ''): string => {
  return process.env[key] || defaultValue;
};

// Helper function to get optional number with default
const getOptionalEnvNumber = (key: string, defaultValue: number): number => {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
};

export const env = {
  // Server Configuration
  PORT: getOptionalEnvNumber('PORT', 4546),

  // Database Configuration (required for database connection)
  DB_USER: getRequiredEnv('DB_USER'),
  DB_PASSWORD: getRequiredEnv('DB_PASSWORD'),
  DB_SERVER: getOptionalEnv('DB_SERVER', 'localhost'),
  DB_PORT: getOptionalEnvNumber('DB_PORT', 1433),
  DB_DATABASE: getOptionalEnv('DB_DATABASE', 'EvergreenDB'),

  // Prisma Database URL (required)
  DATABASE_URL: getRequiredEnv('DATABASE_URL'),

  // JWT Configuration (required for security)
  JWT_SECRET: getRequiredEnv('JWT_SECRET'),
  JWT_SECRET_KEY: getRequiredEnv('JWT_SECRET_KEY'), // for compatibility

  // Cloudinary Configuration (optional)
  CLOUDINARY_CLOUD_NAME: getOptionalEnv('CLOUDINARY_CLOUD_NAME'),
  CLOUDINARY_API_KEY: getOptionalEnv('CLOUDINARY_API_KEY'),
  CLOUDINARY_API_SECRET: getOptionalEnv('CLOUDINARY_API_SECRET'),

  // Email Configuration (required for email functionality)
  EMAIL_HOST: getRequiredEnv('EMAIL_HOST'),
  EMAIL_PORT: getOptionalEnvNumber('EMAIL_PORT', 587),
  EMAIL_SECURE: process.env.EMAIL_SECURE === 'true',
  EMAIL_USERNAME: getRequiredEnv('EMAIL_USERNAME'),
  EMAIL_PASSWORD: getRequiredEnv('EMAIL_PASSWORD'),
  EMAIL_SENDER: getOptionalEnv('EMAIL_SENDER', getOptionalEnv('EMAIL_USERNAME', '')),
  CONTACT_EMAIL: getOptionalEnv('CONTACT_EMAIL', getOptionalEnv('EMAIL_SENDER', '')),

  // SMS Configuration (optional - used for payment notifications)
  SMS_WEBHOOK_URL: getOptionalEnv('SMS_WEBHOOK_URL'),
  SMS_API_KEY: getOptionalEnv('SMS_API_KEY'),
  SMS_SENDER: getOptionalEnv('SMS_SENDER', 'Evergreen'),
};
