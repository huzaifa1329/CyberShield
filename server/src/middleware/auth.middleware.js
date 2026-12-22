
import { createHash } from "node:crypto";

import Session from "../models/Session.js";
import asyncHandler from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(
  async (req, res, next) => {
    const token = req.cookies?.cybershield_session;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const session = await Session.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    })
      .select("+tokenHash")
      .populate({
        path: "userId",
        select: "fullName email role isActive createdAt",
      });

    if (!session || !session.userId) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session.",
      });
    }

    if (!session.userId.isActive) {
      await Session.deleteOne({ _id: session._id });

      return res.status(403).json({
        success: false,
        message: "Your account is disabled.",
      });
    }

    req.user = session.userId;
    req.sessionId = session._id;

    next();
  }
);
