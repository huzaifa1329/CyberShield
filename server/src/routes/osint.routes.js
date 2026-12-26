import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate } from "../middleware/auth.middleware.js";
import { requireUser } from "../middleware/user.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { validateOsintQuery } from "../validators/osint.validator.js";
import { startOsintDiscovery, listOsintDiscoveries, getOsintDiscovery } from "../controllers/osint.controller.js";
import { recordSecurityEvent } from "../services/security-event.service.js";

const router = Router();
const osintLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 4, standardHeaders: "draft-8", legacyHeaders: false,
  handler: (req, res) => {
    void recordSecurityEvent({ req, eventType: "OSINT_RATE_LIMITED", severity: "MEDIUM", actorId: req.user?._id || null, details: "OSINT discovery rate limit exceeded." });
    return res.status(429).json({ success: false, message: "Too many discovery requests. Please wait 15 minutes before retrying." });
  },
});
router.use(authenticate, requireUser);
router.post("/", osintLimiter, validateOsintQuery, asyncHandler(startOsintDiscovery));
router.get("/", asyncHandler(listOsintDiscoveries));
router.get("/:reportId", asyncHandler(getOsintDiscovery));
export default router;
