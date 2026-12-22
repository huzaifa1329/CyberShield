import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  startScan,
  listScans,
  getScanDetails,
} from "../controllers/scanner.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import { validateScan } from "../validators/scanner.validator.js";
import asyncHandler from "../utils/asyncHandler.js";
import { requireUser } from "../middleware/user.middleware.js";
import { recordSecurityEvent } from "../services/security-event.service.js";

const router = Router();


const scanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    void recordSecurityEvent({
      req,
      eventType: "SCAN_RATE_LIMITED",
      severity: "HIGH",
      actorId: req.user?._id || null,
      details: "Website scan rate limit exceeded.",
    });

    return res.status(429).json({
      success: false,
      message: "Too many scan requests. Please try again later.",
    });
  },
});


router.use(authenticate, requireUser);

router.post(
  "/",
  scanLimiter,
  validateScan,
  asyncHandler(startScan)
);

router.get(
  "/",
  asyncHandler(listScans)
);

router.get(
  "/:scanId",
  asyncHandler(getScanDetails)
);

export default router;