import { Router } from "express";
import rateLimit from "express-rate-limit";
import { recordSecurityEvent } from "../services/security-event.service.js";
import {
  register,
  login,
  logout,
  getCurrentUser,
} from "../controllers/auth.controller.js";

import {
  forgotPassword,
  resetPassword,
} from "../controllers/password-reset.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  registerSchema,
  loginSchema,
  validate,
} from "../validators/auth.validator.js";

import {
  forgotPasswordSchema,
  resetPasswordSchema,
  validatePasswordReset,
} from "../validators/password-reset.validator.js";

import asyncHandler from "../utils/asyncHandler.js";
import { env } from "../config/env.js";

const router = Router();

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many registration attempts. Try again later.",
  },
});


const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    void recordSecurityEvent({
      req,
      eventType: "LOGIN_RATE_LIMITED",
      severity: "HIGH",
      details: "Login rate limit exceeded.",
    });

    return res.status(429).json({
      success: false,
      message: "Too many login attempts. Try again later.",
    });
  },
});


const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password reset requests. Please try again later.",
  },
});

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many reset attempts. Please try again later.",
  },
});

// Reject browser requests from untrusted origins.
// Requests without Origin are allowed for CLI/API testing.
const trustedOrigin = (req, res, next) => {
  const origin = req.get("Origin");

  if (origin && origin !== env.CLIENT_URL) {
    return res.status(403).json({
      success: false,
      message: "Untrusted request origin.",
    });
  }

  next();
};

// Registration
router.post(
  "/register",
  trustedOrigin,
  registerLimiter,
  validate(registerSchema),
  asyncHandler(register)
);

// Login
router.post(
  "/login",
  trustedOrigin,
  loginLimiter,
  validate(loginSchema),
  asyncHandler(login)
);

// Forgot password
router.post(
  "/password/forgot",
  trustedOrigin,
  forgotPasswordLimiter,
  validatePasswordReset(forgotPasswordSchema),
  asyncHandler(forgotPassword)
);

// Reset password
router.post(
  "/password/reset",
  trustedOrigin,
  resetPasswordLimiter,
  validatePasswordReset(resetPasswordSchema),
  asyncHandler(resetPassword)
);

// Logout
router.post(
  "/logout",
  trustedOrigin,
  asyncHandler(logout)
);

// Current user
router.get(
  "/me",
  authenticate,
  asyncHandler(getCurrentUser)
);

export default router;