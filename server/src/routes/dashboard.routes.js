
import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getDashboard } from "../controllers/dashboard.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", asyncHandler(getDashboard));

export default router;
