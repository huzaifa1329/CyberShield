import mongoose from "mongoose";
import { createOsintReport, listOsintReports, getOsintReport } from "../services/osint.service.js";

export async function startOsintDiscovery(req, res) {
  const report = await createOsintReport(req.user._id, req.validatedBody);
  return res.status(201).json({ success: true, message: "Digital footprint discovery completed.", data: report });
}
export async function listOsintDiscoveries(req, res) {
  const reports = await listOsintReports(req.user._id);
  return res.status(200).json({ success: true, count: reports.length, data: reports });
}
export async function getOsintDiscovery(req, res) {
  if (!mongoose.isValidObjectId(req.params.reportId)) return res.status(400).json({ success: false, message: "Invalid report ID." });
  const report = await getOsintReport(req.user._id, req.params.reportId);
  if (!report) return res.status(404).json({ success: false, message: "OSINT report not found." });
  return res.status(200).json({ success: true, data: report });
}
