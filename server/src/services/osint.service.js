import OsintReport from "../models/OsintReport.js";
import { runOsintDiscovery } from "../scanners/osint.scanner.js";

export async function createOsintReport(userId, input) {
  const result = await runOsintDiscovery(input);
  const report = await OsintReport.create({ userId, ...result });
  return report;
}
export async function listOsintReports(userId) {
  return OsintReport.find({ userId }).sort({ createdAt: -1 }).limit(25).select("-__v");
}
export async function getOsintReport(userId, reportId) {
  return OsintReport.findOne({ _id: reportId, userId }).select("-__v");
}
