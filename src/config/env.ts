import "dotenv/config";
import { z } from "zod";

const redisUrlSchema = z
  .url()
  .refine(
    (value) => ["redis:", "rediss:"].includes(new URL(value).protocol),
    "REDIS_URL must use redis:// or rediss://",
  );

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(3000),

  DATABASE_URL: z.string().optional(),

  REDIS_URL: redisUrlSchema,

  OPENAI_API_KEY: z.string().optional(),

  GITHUB_APP_ID: z.string().optional(),

  GITHUB_WEBHOOK_SECRET: z.string().optional(),


});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsedEnv.data;
