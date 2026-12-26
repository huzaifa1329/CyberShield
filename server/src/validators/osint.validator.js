import { z } from "zod";

export const validateOsintQuery = (req, res, next) => {
  const schema = z.object({
    query: z.string().trim().min(2).max(180),
    queryType: z.enum(["WEBSITE", "ORGANIZATION"]).default("ORGANIZATION"),
    knownWebsite: z.string().trim().max(253).optional().or(z.literal("")),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Enter an organization name or public website (2–180 characters).",
      errors: parsed.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
    });
  }

  req.validatedBody = parsed.data;
  return next();
};
