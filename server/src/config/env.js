const { z } = require('zod');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().min(1),
  REDIS_URL: z.string().min(1).optional().or(z.literal('')),
  SERVER_URL: z.string().url().optional().or(z.literal('')),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('30d'),
  JWT_ISSUER: z.string().min(1).default('portfolio-admin'),
  JWT_AUDIENCE: z.string().min(1).default('portfolio-admin-api'),
  GOOGLE_CLIENT_ID: z.string().optional().or(z.literal('')),
  GOOGLE_CLIENT_SECRET: z.string().optional().or(z.literal('')),
  GOOGLE_CALLBACK_URL: z.string().url().optional().or(z.literal('')),
  ADMIN_EMAIL: z.string().email().optional().or(z.literal('')),
  ADMIN_EMAILS: z.string().optional().or(z.literal('')),
  CLOUDINARY_CLOUD_NAME: z.string().optional().or(z.literal('')),
  CLOUDINARY_API_KEY: z.string().optional().or(z.literal('')),
  CLOUDINARY_API_SECRET: z.string().optional().or(z.literal('')),
  RESEND_API_KEY: z.string().optional().or(z.literal('')),
  EMAIL_FROM: z.string().email().optional().or(z.literal('')),
  EMAIL_TO: z.string().email().optional().or(z.literal('')),
  YOUR_WHATSAPP_JID: z.string().optional().or(z.literal('')),
  PRO_CLIENT_URL: z.string().url().optional().or(z.literal('')),
  PHOTO_CLIENT_URL: z.string().url().optional().or(z.literal('')),
  ADMIN_CLIENT_URL: z.string().url().optional().or(z.literal(''))
}).superRefine((value, ctx) => {
  if (value.NODE_ENV !== 'production') return;
  const required = [
    ['REDIS_URL', value.REDIS_URL],
    ['SERVER_URL', value.SERVER_URL],
    ['GOOGLE_CLIENT_ID', value.GOOGLE_CLIENT_ID],
    ['GOOGLE_CLIENT_SECRET', value.GOOGLE_CLIENT_SECRET],
    ['GOOGLE_CALLBACK_URL', value.GOOGLE_CALLBACK_URL],
    ['ADMIN_EMAIL', value.ADMIN_EMAIL],
    ['PRO_CLIENT_URL', value.PRO_CLIENT_URL],
    ['PHOTO_CLIENT_URL', value.PHOTO_CLIENT_URL],
    ['ADMIN_CLIENT_URL', value.ADMIN_CLIENT_URL]
  ];
  for (const [field, fieldValue] of required) {
    if (!String(fieldValue || '').trim()) {
      ctx.addIssue({ code: 'custom', path: [field], message: 'Required in production' });
    }
  }
});

function validateEnv(env = process.env) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.') || 'environment').join(', ');
    throw new Error(`Invalid environment configuration: ${fields}`);
  }
  return result.data;
}

module.exports = { validateEnv };
