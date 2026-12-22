
import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { downloadScanReport } from "../controllers/report.controller.js";

const router = Router();

router.use(authenticate);

router.get("/:scanId/pdf", asyncHandler(downloadScanReport));

export default router;
