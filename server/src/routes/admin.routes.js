
import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import { requireAdmin } from "../middleware/admin.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  getAdminOverview,
  getAdminUsers,
  updateUserStatus,
  getAdminScans,
  getAdminAuditLogs,
  getAdminSecurityEvents,
  getAdminSuspiciousUsers,
updateSecurityEventStatus,
} from "../controllers/admin.controller.js";

const router = Router();

// Every route requires authentication and administrator privileges.
router.use(authenticate, requireAdmin);

router.get("/overview", asyncHandler(getAdminOverview));
router.get("/users", asyncHandler(getAdminUsers));
router.patch("/users/:userId/status", asyncHandler(updateUserStatus));
router.get("/scans", asyncHandler(getAdminScans));
router.get("/audit-logs", asyncHandler(getAdminAuditLogs));
router.get("/security-events", asyncHandler(getAdminSecurityEvents));
router.get("/suspicious-users", asyncHandler(getAdminSuspiciousUsers));

router.patch( "/security-events/:eventId", asyncHandler(updateSecurityEventStatus) );

export default router;
