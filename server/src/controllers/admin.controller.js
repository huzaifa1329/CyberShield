
import mongoose from "mongoose";
import User from "../models/User.js";
import Scan from "../models/Scan.js";
import Session from "../models/Session.js";
import AuditLog from "../models/AuditLog.js";
import SecurityEvent from "../models/SecurityEvent.js";
const getPagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number.parseInt(query.limit, 10) || 10)
  );

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAdminOverview = async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalScans,
    completedScans,
    failedScans,
    riskDistribution,
    recentScans,
  ] = await Promise.all([
User.countDocuments({ role: "user" }),
User.countDocuments({ role: "user", isActive: true }),
    Scan.countDocuments(),
    Scan.countDocuments({ status: "COMPLETED" }),
    Scan.countDocuments({ status: "FAILED" }),
    Scan.aggregate([
      { $match: { status: "COMPLETED" } },
      {
        $group: {
          _id: "$riskLevel",
          count: { $sum: 1 },
        },
      },
    ]),
    Scan.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("userId", "fullName email")
      .select("target status riskScore riskLevel createdAt userId")
      .lean(),
  ]);

  const riskStats = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    SECURE: 0,
  };

  riskDistribution.forEach((item) => {
    riskStats[item._id] = item.count;
  });

  return res.status(200).json({
    success: true,
    data: {
      users: {
        total: totalUsers,
        active: activeUsers,
        disabled: totalUsers - activeUsers,
      },
      scans: {
        total: totalScans,
        completed: completedScans,
        failed: failedScans,
      },
      riskDistribution: riskStats,
      recentScans,
    },
  });
};


export const getAdminUsers = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  // Admin accounts must never appear in User Management.
  const filter = { role: "user" };

  if (req.query.search) {
    const search = escapeRegex(req.query.search.trim());

    filter.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  if (req.query.status === "active") {
    filter.isActive = true;
  } else if (req.query.status === "disabled") {
    filter.isActive = false;
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("_id fullName email isActive createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
};



export const updateUserStatus = async (req, res) => {
  const { userId } = req.params;
  const { isActive, reason } = req.body;

  if (!mongoose.isValidObjectId(userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid user ID.",
    });
  }

  if (typeof isActive !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "isActive must be true or false.",
    });
  }

  if (String(req.user._id) === String(userId)) {
    return res.status(400).json({
      success: false,
      message: "You cannot change your own account status.",
    });
  }

  const cleanReason =
    typeof reason === "string" ? reason.trim() : "";

  if (cleanReason.length < 10 || cleanReason.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Reason must contain between 10 and 500 characters.",
    });
  }

  const targetUser = await User.findById(userId);

  if (!targetUser) {
    return res.status(404).json({
      success: false,
      message: "User not found.",
    });
  }

  if (targetUser.role === "admin") {
    return res.status(403).json({
      success: false,
      message: "Administrator accounts are protected.",
    });
  }

  if (targetUser.isActive === isActive) {
    return res.status(200).json({
      success: true,
      message: `User is already ${isActive ? "active" : "disabled"}.`,
      data: {
        user: {
          id: targetUser._id,
          fullName: targetUser.fullName,
          email: targetUser.email,
          role: targetUser.role,
          isActive: targetUser.isActive,
        },
      },
    });
  }

  // Update account and write its audit record in one transaction.
  const mongoSession = await mongoose.startSession();

  try {
    await mongoSession.withTransaction(async () => {
      targetUser.isActive = isActive;
      await targetUser.save({ session: mongoSession });

      if (!isActive) {
        await Session.deleteMany(
          { userId: targetUser._id },
          { session: mongoSession }
        );
      }

      await AuditLog.create(
        [
          {
            actorId: req.user._id,
            targetUserId: targetUser._id,
            action: isActive
              ? "ACCOUNT_ACTIVATED"
              : "ACCOUNT_DISABLED",
            reason: cleanReason,
            ipAddress: req.ip || null,
            userAgent: req.get("user-agent") || null,
          },
        ],
        { session: mongoSession }
      );
    });
  } finally {
    await mongoSession.endSession();
  }

  return res.status(200).json({
    success: true,
    message: `User ${isActive ? "activated" : "disabled"} successfully.`,
    data: {
      user: {
        id: targetUser._id,
        fullName: targetUser.fullName,
        email: targetUser.email,
        role: targetUser.role,
        isActive: targetUser.isActive,
      },
    },
  });
};


export const getAdminScans = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.status && ["COMPLETED", "FAILED"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  if (
    req.query.riskLevel &&
    ["CRITICAL", "HIGH", "MEDIUM", "LOW", "SECURE"].includes(
      req.query.riskLevel
    )
  ) {
    filter.riskLevel = req.query.riskLevel;
  }

  if (req.query.search) {
    const search = escapeRegex(req.query.search.trim());
    filter.target = { $regex: search, $options: "i" };
  }

  const [scans, total] = await Promise.all([
    Scan.find(filter)
      .populate("userId", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Scan.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      scans,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
};


export const getAdminAuditLogs = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};

  if (
    req.query.action &&
    ["ACCOUNT_DISABLED", "ACCOUNT_ACTIVATED"].includes(req.query.action)
  ) {
    filter.action = req.query.action;
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate("actorId", "fullName email")
      .populate("targetUserId", "fullName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    AuditLog.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
};



export const getAdminSecurityEvents = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const filter = {};

  const allowedTypes = [
    "LOGIN_FAILED",
    "LOGIN_BLOCKED_DISABLED",
    "LOGIN_RATE_LIMITED",
    "SCAN_RATE_LIMITED",
    "SSRF_BLOCKED",
    "ABUSE_PATTERN_DETECTED",
  ];

  const allowedSeverities = [
    "LOW",
    "MEDIUM",
    "HIGH",
    "CRITICAL",
  ];

  const allowedStatuses = [
    "OPEN",
    "REVIEWED",
    "RESOLVED",
  ];

  if (allowedTypes.includes(req.query.eventType)) {
    filter.eventType = req.query.eventType;
  }

  if (allowedSeverities.includes(req.query.severity)) {
    filter.severity = req.query.severity;
  }

  if (allowedStatuses.includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [events, total, openCount, highSeverityCount] =
    await Promise.all([
      SecurityEvent.find(filter)
        .populate("actorId", "fullName email")
        .populate("reviewedBy", "fullName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      SecurityEvent.countDocuments(filter),

      SecurityEvent.countDocuments({
        status: "OPEN",
      }),

      SecurityEvent.countDocuments({
        severity: { $in: ["HIGH", "CRITICAL"] },
        status: { $ne: "RESOLVED" },
      }),
    ]);

  return res.status(200).json({
    success: true,
    data: {
      events,
      statistics: {
        total: await SecurityEvent.countDocuments(),
        open: openCount,
        highSeverity: highSeverityCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
};


export const getAdminSuspiciousUsers = async (req, res) => {
  const windowMinutes = Math.min(
    1440,
    Math.max(15, Number.parseInt(req.query.windowMinutes, 10) || 60)
  );
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);

  const grouped = await SecurityEvent.aggregate([
    {
      $match: {
        actorId: { $ne: null },
        eventType: {
          $in: [
            "LOGIN_FAILED",
            "LOGIN_BLOCKED_DISABLED",
            "LOGIN_RATE_LIMITED",
            "SCAN_RATE_LIMITED",
            "SSRF_BLOCKED",
          ],
        },
        createdAt: { $gte: since },
      },
    },
    { $sort: { createdAt: 1 } },
    {
      $group: {
        _id: "$actorId",
        eventCount: { $sum: 1 },
        eventTypes: { $addToSet: "$eventType" },
        highSeverityCount: {
          $sum: {
            $cond: [
              { $in: ["$severity", ["HIGH", "CRITICAL"]] },
              1,
              0,
            ],
          },
        },
        lastActivity: { $max: "$createdAt" },
        lastIp: { $last: "$ipAddress" },
      },
    },
    {
      $match: {
        $or: [
          { eventCount: { $gte: 3 } },
          { highSeverityCount: { $gte: 2 } },
          { eventTypes: "SSRF_BLOCKED", eventCount: { $gte: 2 } },
        ],
      },
    },
    { $sort: { eventCount: -1, lastActivity: -1 } },
    { $limit: 50 },
  ]);

  const ids = grouped.map((item) => item._id);
  const users = await User.find({ _id: { $in: ids }, role: "user" })
    .select("_id fullName email isActive")
    .lean();

  const userMap = new Map(users.map((user) => [String(user._id), user]));
  const suspiciousUsers = grouped
    .map((item) => ({
      user: userMap.get(String(item._id)) || null,
      eventCount: item.eventCount,
      eventTypes: item.eventTypes,
      highSeverityCount: item.highSeverityCount,
      lastActivity: item.lastActivity,
      lastIp: item.lastIp || "Unavailable",
      windowMinutes,
      reviewRequired: true,
    }))
    .filter((item) => item.user);

  return res.status(200).json({
    success: true,
    data: {
      suspiciousUsers,
      windowMinutes,
      thresholdNote:
        "Users are flagged for administrator review based on recent recorded events. This is a heuristic signal, not proof of malicious intent.",
    },
  });
};

export const updateSecurityEventStatus = async (req, res) => {
  const { eventId } = req.params;
  const { status, resolutionNote } = req.body;

  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid security event ID.",
    });
  }

  if (!["OPEN", "REVIEWED", "RESOLVED"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid security event status.",
    });
  }

  const cleanNote =
    typeof resolutionNote === "string"
      ? resolutionNote.trim()
      : "";

  if (
    status === "RESOLVED" &&
    (cleanNote.length < 10 || cleanNote.length > 500)
  ) {
    return res.status(400).json({
      success: false,
      message: "A resolution note of 10–500 characters is required.",
    });
  }

  const event = await SecurityEvent.findById(eventId);

  if (!event) {
    return res.status(404).json({
      success: false,
      message: "Security event not found.",
    });
  }

  event.status = status;
  event.reviewedBy = req.user._id;
  event.reviewedAt = new Date();
  event.resolutionNote =
    status === "RESOLVED" ? cleanNote : null;

  await event.save();

  return res.status(200).json({
    success: true,
    message: "Security event updated successfully.",
    data: { event },
  });
};
