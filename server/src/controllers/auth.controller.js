
import {
  recordSecurityEvent,
  maskEmail,
} from "../services/security-event.service.js";
import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";

import User from "../models/User.js";
import Session from "../models/Session.js";
import { env } from "../config/env.js";

const COOKIE_NAME = "cybershield_session";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.NODE_ENV === "production" ? "none" : "strict",
  path: "/",
  maxAge: SESSION_DURATION,
};

const clearSessionCookie = (res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "none" : "strict",
    path: "/",
  });
};

const serializeUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const createSession = async (userId, res) => {
  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION
  );

  await Session.create({
    userId,
    tokenHash,
    expiresAt,
  });

  res.cookie(COOKIE_NAME, token, cookieOptions);
};

export const register = async (req, res) => {
  const { fullName, email, password } = req.validatedBody;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
    });
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  const user = await User.create({
    fullName,
    email,
    passwordHash,
  });

  await createSession(user._id, res);

  return res.status(201).json({
    success: true,
    message: "Account created successfully.",
    data: {
      user: serializeUser(user),
    },
  });
};


export const login = async (req, res) => {
  const { email, password } = req.validatedBody;

  const user = await User.findOne({ email })
    .select("+passwordHash");

  if (!user) {
    await recordSecurityEvent({
      req,
      eventType: "LOGIN_FAILED",
      severity: "MEDIUM",
      identifierHint: maskEmail(email),
      details: "Login failed: account was not found.",
    });

    return res.status(401).json({
      success: false,
      message: "Invalid email or password.",
    });
  }

  if (!user.isActive) {
    await recordSecurityEvent({
      req,
      eventType: "LOGIN_BLOCKED_DISABLED",
      severity: "MEDIUM",
      actorId: user._id,
      identifierHint: maskEmail(email),
      details: "Login blocked because the account is disabled.",
    });

    return res.status(403).json({
      success: false,
      message: "Your account is disabled.",
    });
  }

  const passwordMatches = await argon2.verify(
    user.passwordHash,
    password
  );

  if (!passwordMatches) {
    await recordSecurityEvent({
      req,
      eventType: "LOGIN_FAILED",
      severity: "MEDIUM",
      actorId: user._id,
      identifierHint: maskEmail(email),
      details: "Login failed: password verification was unsuccessful.",
    });

    return res.status(401).json({
      success: false,
      message: "Invalid email or password.",
    });
  }

  const existingToken = req.cookies?.[COOKIE_NAME];

  if (existingToken) {
    const oldHash = createHash("sha256")
      .update(existingToken)
      .digest("hex");

    await Session.deleteOne({ tokenHash: oldHash });
  }

  await createSession(user._id, res);

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    data: {
      user: serializeUser(user),
    },
  });
};


export const getCurrentUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: serializeUser(req.user),
    },
  });
};

export const logout = async (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];

  if (token) {
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    await Session.deleteOne({ tokenHash });
  }

  clearSessionCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logout successful.",
  });
};
