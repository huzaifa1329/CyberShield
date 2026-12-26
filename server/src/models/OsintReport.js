import mongoose from "mongoose";

const assetSchema = new mongoose.Schema({
  assetType: { type: String, enum: ["DOMAIN", "SUBDOMAIN", "WEBSITE", "SOCIAL_PROFILE", "IP", "CERTIFICATE", "TECHNOLOGY", "DNS_RECORD"], required: true },
  value: { type: String, required: true, trim: true },
  normalizedValue: { type: String, default: "", trim: true },
  source: { type: String, default: "" },
  sourceUrl: { type: String, default: "" },
  confidence: { type: String, enum: ["HIGH", "MEDIUM", "LOW", "UNVERIFIED"], default: "UNVERIFIED" },
  verification: { type: String, enum: ["VERIFIED", "POTENTIAL_MATCH", "UNVERIFIED"], default: "UNVERIFIED" },
  notes: { type: String, default: "" },
}, { _id: false });

const osintReportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  query: { type: String, required: true, trim: true },
  queryType: { type: String, enum: ["WEBSITE", "ORGANIZATION"], required: true },
  organizationName: { type: String, default: "" },
  primaryDomain: { type: String, default: "" },
  status: { type: String, enum: ["COMPLETED", "PARTIAL", "FAILED"], default: "PARTIAL" },
  summary: {
    domains: { type: Number, default: 0 },
    subdomains: { type: Number, default: 0 },
    websites: { type: Number, default: 0 },
    socialProfiles: { type: Number, default: 0 },
    ipAddresses: { type: Number, default: 0 },
    dnsRecords: { type: Number, default: 0 },
  },
  assets: { type: [assetSchema], default: [] },
  sources: { type: [String], default: [] },
  warnings: { type: [String], default: [] },
  durationMs: { type: Number, default: 0 },
}, { timestamps: true, versionKey: false });

osintReportSchema.index({ userId: 1, createdAt: -1 });
export default mongoose.model("OsintReport", osintReportSchema);
