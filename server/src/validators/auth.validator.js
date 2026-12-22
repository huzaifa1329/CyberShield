
import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(80, "Name cannot exceed 80 characters."),

  email: z.string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(254),

  password: z.string()
    .min(12, "Password must contain at least 12 characters.")
    .max(128, "Password cannot exceed 128 characters.")
    .regex(/[A-Z]/, "Password must contain an uppercase letter.")
    .regex(/[a-z]/, "Password must contain a lowercase letter.")
    .regex(/[0-9]/, "Password must contain a number.")
    .regex(/[^A-Za-z0-9]/, "Password must contain a special character."),
}).strict();

export const loginSchema = z.object({
  email: z.string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address.")
    .max(254),

  password: z.string()
    .min(1, "Password is required.")
    .max(128),
}).strict();

export const validate = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    req.validatedBody = result.data;
    next();
  };
};
