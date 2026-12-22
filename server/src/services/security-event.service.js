import SecurityEvent from "../models/SecurityEvent.js";

const DETECTION_RULES = [
  {
    eventType: "LOGIN_FAILED",
    threshold: 5,
    windowMinutes: 15,
    label: "5 or more failed login attempts within 15 minutes",
  },
  {
    eventType: "LOGIN_RATE_LIMITED",
    threshold: 2,
    windowMinutes: 30,
    label: "Repeated login rate-limit events within 30 minutes",
  },
  {
    eventType: "SCAN_RATE_LIMITED",
    threshold: 2,
    windowMinutes: 30,
    label: "Repeated scan rate-limit events within 30 minutes",
  },
  {
    eventType: "SSRF_BLOCKED",
    threshold: 3,
    windowMinutes: 30,
    label: "3 or more blocked SSRF attempts within 30 minutes",
  },
];

const TRACKED_EVENTS = DETECTION_RULES.map((rule) => rule.eventType);

async function evaluateAbusePattern(event) {
  if (!event.actorId && !event.ipAddress) return;

  const now = Date.now();

  for (const rule of DETECTION_RULES) {
    if (event.eventType !== rule.eventType) continue;

    const since = new Date(now - rule.windowMinutes * 60 * 1000);
    const identityFilter = event.actorId
      ? { actorId: event.actorId }
      : { ipAddress: event.ipAddress };

    const count = await SecurityEvent.countDocuments({
      ...identityFilter,
      eventType: rule.eventType,
      createdAt: { $gte: since },
    });

    if (count < rule.threshold) continue;

    // Avoid flooding the admin event feed with duplicate alerts for the same
    // identity and rule during the active detection window.
    const duplicateAlert = await SecurityEvent.findOne({
      ...identityFilter,
      eventType: "ABUSE_PATTERN_DETECTED",
      createdAt: { $gte: since },
      details: { $regex: rule.eventType },
    }).lean();

    if (duplicateAlert) continue;

    await SecurityEvent.create({
      eventType: "ABUSE_PATTERN_DETECTED",
      severity: "HIGH",
      actorId: event.actorId || null,
      identifierHint: event.identifierHint || null,
      ipAddress: event.ipAddress || null,
      userAgent: event.userAgent || null,
      requestId: event.requestId || null,
      details: `Suspicious activity threshold triggered: ${rule.label}. Source event: ${rule.eventType}; observed count: ${count}; window: ${rule.windowMinutes} minutes. Requires administrator review; account was not automatically disabled.`,
    });
  }

  // General burst signal: three or more distinct tracked event types or
  // five events total in the last 30 minutes for a known account.
  if (event.actorId) {
    const since = new Date(now - 30 * 60 * 1000);
    const recentCount = await SecurityEvent.countDocuments({
      actorId: event.actorId,
      eventType: { $in: TRACKED_EVENTS },
      createdAt: { $gte: since },
    });

    if (recentCount >= 5) {
      const exists = await SecurityEvent.findOne({
        actorId: event.actorId,
        eventType: "ABUSE_PATTERN_DETECTED",
        createdAt: { $gte: since },
        details: { $regex: "combined security-event burst" },
      }).lean();

      if (!exists) {
        await SecurityEvent.create({
          eventType: "ABUSE_PATTERN_DETECTED",
          severity: "HIGH",
          actorId: event.actorId,
          identifierHint: event.identifierHint || null,
          ipAddress: event.ipAddress || null,
          userAgent: event.userAgent || null,
          requestId: event.requestId || null,
          details: `Suspicious activity threshold triggered: combined security-event burst; observed count: ${recentCount}; window: 30 minutes. Requires administrator review; account was not automatically disabled.`,
        });
      }
    }
  }
}

export const recordSecurityEvent = async ({
  req,
  eventType,
  severity = "MEDIUM",
  actorId = null,
  identifierHint = null,
  details,
}) => {
  try {
    const event = await SecurityEvent.create({
      eventType,
      severity,
      actorId,
      identifierHint,
      ipAddress: req?.ip?.slice(0, 64) || null,
      userAgent: req?.get("user-agent")?.slice(0, 500) || null,
      requestId: req?.requestId || null,
      details,
    });

    // Detection is best-effort and must never break the request path.
    try {
      await evaluateAbusePattern(event);
    } catch {
      // Keep the original event even if pattern analysis fails.
    }

    return true;
  } catch {
    // Security-event logging must not interrupt the main request.
    return false;
  }
};

export const maskEmail = (email) => {
  if (typeof email !== "string" || !email.includes("@")) {
    return null;
  }

  const [local, domain] = email.toLowerCase().split("@");
  return `${local.slice(0, 2)}***@${domain}`;
};
