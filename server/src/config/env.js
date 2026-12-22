import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535)
    .default(5000),

    NMAP_PATH: z.string().default("nmap"),

  CLIENT_URL: z.string().url(),

  MONGODB_URI: z.string().min(1),

  SESSION_SECRET: z.string().min(32),

  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
  SMTP_SECURE: z.enum(["true", "false"]).default("true")
    .transform((value) => value === "true"),
  SMTP_USER: z.string().email().optional(),
  SMTP_PASS: z.string().min(1).optional(),
  SMTP_FROM_NAME: z.string().default("CyberShield Security"),

});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Environment validation failed:");
  console.error(result.error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  })));

  process.exit(1);
}

export const env = Object.freeze(result.data);