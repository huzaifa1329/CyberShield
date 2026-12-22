import mongoose from "mongoose";
import { recordSecurityEvent } from "../services/security-event.service.js";
import {
  executeWebsiteScan,
  getUserScans,
  getUserScanById,
} from "../services/scanner.service.js";

export async function startScan(req, res) {
  const { target } = req.validatedBody;

  let scan;

  try {
    scan = await executeWebsiteScan(req.user._id, target);
  } catch (error) {
    const blockedTargetPattern =
      /private or local network|non-public IP|direct IP address scanning|cross-domain redirects are blocked|restricted internal/i;

    if (
      error?.statusCode === 400 &&
      blockedTargetPattern.test(error.message || "")
    ) {
      await recordSecurityEvent({
        req,
        eventType: "SSRF_BLOCKED",
        severity: "HIGH",
        actorId: req.user?._id || null,
        details:
          "A scan request was rejected by CyberShield target validation because it matched a private, local, direct-IP, or restricted redirect rule. Target details are intentionally omitted from the event record.",
      });
    }

    throw error;
  }

  return res.status(201).json({
    success: true,
    message: "Website scan completed successfully.",
    data: scan,
  });
}

export async function listScans(req, res) {
  const scans = await getUserScans(req.user._id);

  return res.status(200).json({
    success: true,
    count: scans.length,
    data: scans,
  });
}

export async function getScanDetails(req, res) {
  const { scanId } = req.params;

  if (!mongoose.isValidObjectId(scanId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid scan ID.",
    });
  }

  const scan = await getUserScanById(
    req.user._id,
    scanId
  );

  if (!scan) {
    return res.status(404).json({
      success: false,
      message: "Scan not found.",
    });
  }

  return res.status(200).json({
    success: true,
    data: scan,
  });
}