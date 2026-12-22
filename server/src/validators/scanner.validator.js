
import { z } from "zod";

const scanSchema = z.object({
  target: z
    .string()
    .trim()
    .min(1, "Website URL is required.")
    .max(2048, "URL is too long.")
    .url("Enter a valid website URL."),

  authorizationConfirmed: z
    .boolean()
    .refine(
      (value) => value === true,
      "You must confirm that you have permission to scan this website."
    ),
}).strict();

export function validateScan(req, res, next) {
  const result = scanSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid scan request.",
      errors: result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  req.validatedBody = result.data;
  return next();
}
