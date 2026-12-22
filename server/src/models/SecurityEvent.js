
import mongoose from "mongoose";

const securityEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: [
        "LOGIN_FAILED",
        "LOGIN_BLOCKED_DISABLED",
        "LOGIN_RATE_LIMITED",
        "SCAN_RATE_LIMITED",
        "SSRF_BLOCKED",
        "ABUSE_PATTERN_DETECTED",
      ],
      required: true,
      index: true,
    },

    severity: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
      required: true,
      default: "MEDIUM",
    },

    status: {
      type: String,
      enum: ["OPEN", "REVIEWED", "RESOLVED"],
      default: "OPEN",
      index: true,
    },

    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    identifierHint: {
      type: String,
      default: null,
      maxlength: 120,
    },

    ipAddress: {
      type: String,
      default: null,
      maxlength: 64,
    },

    userAgent: {
      type: String,
      default: null,
      maxlength: 500,
    },

    requestId: {
      type: String,
      default: null,
      maxlength: 100,
    },

    details: {
      type: String,
      required: true,
      maxlength: 500,
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    resolutionNote: {
      type: String,
      default: null,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

securityEventSchema.index({ createdAt: -1 });
securityEventSchema.index({ status: 1, createdAt: -1 });
securityEventSchema.index({ eventType: 1, createdAt: -1 });

const SecurityEvent = mongoose.model(
  "SecurityEvent",
  securityEventSchema
);

export default SecurityEvent;
