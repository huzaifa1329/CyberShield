import argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";

import User from "../models/User.js";
import Session from "../models/Session.js";
import PasswordResetToken from "../models/PasswordResetToken.js";

import { env } from "../config/env.js";
import { sendPasswordResetEmail } from "../services/email.service.js";

const RESET_TOKEN_DURATION = 15 * 60 * 1000;

const hashToken = (token) =>
  createHash("sha256")
    .update(token)
    .digest("hex");

const genericResponse = {
  success: true,
  message: "If an account exists for that email address, a password reset link has been sent.",
};

export const forgotPassword = async (req, res) => {
  const { email } = req.validatedBody;

  const user = await User.findOne({
    email,
    isActive: true,
  });

  // Do not reveal whether an account exists.
  if (!user) {
    return res.status(200).json(genericResponse);
  }

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  const expiresAt = new Date(
    Date.now() + RESET_TOKEN_DURATION
  );

  // A new request invalidates any older reset link.
  await PasswordResetToken.deleteMany({
    userId: user._id,
  });

  await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  const resetUrl = new URL(
    "/reset-password",
    env.CLIENT_URL
  );

  resetUrl.searchParams.set("token", rawToken);

  try {
    await sendPasswordResetEmail({
      email: user.email,
      fullName: user.fullName,
      resetUrl: resetUrl.toString(),
    });
  } catch (error) {
    // Do not expose SMTP errors or account details to the requester.
    await PasswordResetToken.deleteOne({ tokenHash });

    console.error(
      `[Password Reset] Email delivery failed. Request ID: ${req.requestId}`,
      error.message
    );
  }

  return res.status(200).json(genericResponse);
};

export const resetPassword = async (req, res) => {
  const { token, password } = req.validatedBody;

  const tokenHash = hashToken(token);
  const now = new Date();

  // Atomically mark the token as used.
  // A token cannot be consumed twice by concurrent requests.
  const resetRecord = await PasswordResetToken.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        usedAt: now,
      },
    },
    {
      new: true,
    }
  );

  if (!resetRecord) {
    return res.status(400).json({
      success: false,
      message: "This password reset link is invalid or has expired. Please request a new link.",
    });
  }

  const user = await User.findOne({
    _id: resetRecord.userId,
    isActive: true,
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      message: "This password reset link is invalid or has expired. Please request a new link.",
    });
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  user.passwordHash = passwordHash;
  await user.save();

  // Force logout on every browser and device.
  await Session.deleteMany({
    userId: user._id,
  });

  // Remove all remaining reset links for this account.
  await PasswordResetToken.deleteMany({
    userId: user._id,
  });

  return res.status(200).json({
    success: true,
    message: "Your password has been reset successfully. Please sign in with your new password.",
  });
};