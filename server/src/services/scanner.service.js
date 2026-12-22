
import {
  scanWebsite,
  calculateRisk,
} from "../scanners/website.scanner.js";

import { scanTls } from "../scanners/tls.scanner.js";
import { scanNetwork } from "../scanners/nmap.scanner.js";
import { scanDns } from "../scanners/dns.scanner.js";
import { scanOwasp } from "../scanners/owasp.scanner.js";

import { enrichFindings } from "../scanners/cvss-mitre.scanner.js";
import { assessFindingCvss } from "../scanners/cvss.scanner.js";

import Scan from "../models/Scan.js";

const SENSITIVE_PORTS = new Set([
  445,
  3389,
  3306,
  5432,
  9200,
  27017,
]);

function createNetworkFindings(openPorts = []) {
  return openPorts
    .filter((item) => SENSITIVE_PORTS.has(item.port))
    .map((item) => ({
      title: `Potentially Exposed ${item.service} Service`,
      severity: "MEDIUM",
      description:
        "A potentially sensitive network service is reachable on a public TCP port. This does not establish whether the service is vulnerable or whether authentication is enabled.",
      evidence:
        `TCP port ${item.port} (${item.service}) was reported open by Nmap.`,
      recommendation:
        "Review whether this service needs public internet access. Restrict inbound connections using firewall rules and allow only trusted addresses where possible.",
    }));
}

function createDnsFailure(target, error) {
  let domain = "";

  try {
    domain = new URL(target).hostname;
  } catch {
    // Keep domain empty if the target cannot be parsed.
  }

  return {
    status: "FAILED",
    domain,
    findings: [
      {
        title: "DNS Assessment Unavailable",
        severity: "INFO",
        description:
          "The DNS assessment could not be completed. Other scan modules can still provide their results.",
        evidence:
          error?.message || "DNS assessment failed.",
        recommendation:
          "Check DNS resolver connectivity and retry the assessment.",
      },
    ],
    errorMessage:
      error?.message || "DNS assessment failed.",
  };
}

function createNetworkFailure(resolvedAddresses, error) {
  return {
    status: "FAILED",
    scannedHost:
      resolvedAddresses?.[0]?.address || "",
    scannedPorts: [],
    openPorts: [],
    openPortCount: 0,
    errorMessage:
      error?.message || "Network assessment failed.",
  };
}

function createNetworkUnavailableFinding(networkResult) {
  return {
    title: "Network Port Assessment Unavailable",
    severity: "INFO",
    description:
      "The network port assessment could not be completed. Website, TLS, DNS and other available assessment results are still available.",
    evidence:
      networkResult.errorMessage ||
      "Network assessment failed.",
    recommendation:
      "Check the Nmap installation, executable path, and network connectivity before repeating the assessment.",
  };
}

function assessFindings(findings) {
  // CVSS assessment is separate from MITRE mapping.
  const cvssFindings = findings.map((finding) => ({
    ...finding,
    cvss: assessFindingCvss(finding),
  }));

  // MITRE mapping enriches findings without replacing CVSS.
  return enrichFindings(cvssFindings);
}

export async function executeWebsiteScan(userId, target) {
  const websiteResult = await scanWebsite(target);
  const tlsResult = await scanTls(target);

  const {
    resolvedAddresses,
    ...websiteData
  } = websiteResult;

  const dnsTarget = websiteResult.finalUrl || target;

  // DNS and network assessments are independent modules.
  const [dnsResult, networkResult] = await Promise.all([
    scanDns(dnsTarget).catch((error) =>
      createDnsFailure(dnsTarget, error)
    ),

    scanNetwork(resolvedAddresses).catch((error) =>
      createNetworkFailure(resolvedAddresses, error)
    ),
  ]);

  const findings = [
    ...(websiteResult.findings || []),
    ...(tlsResult.findings || []),
    ...createNetworkFindings(networkResult.openPorts),
    ...(dnsResult.findings || []),
  ];

  if (networkResult.status === "FAILED") {
    findings.push(
      createNetworkUnavailableFinding(networkResult)
    );
  }

  // CVSS scoring and MITRE mapping.
  const enrichedFindings = assessFindings(findings);

  // OWASP categorization uses the original detection evidence.
  const owaspResult = scanOwasp(findings);

  // Existing CyberShield risk scoring remains unchanged.
  const risk = calculateRisk(enrichedFindings);

  const scan = await Scan.create({
    userId,
    ...websiteData,
    tls: tlsResult.certificate,
    network: networkResult,
    dns: dnsResult,
    owasp: owaspResult,
    findings: enrichedFindings,
    riskScore: risk.score,
    riskLevel: risk.level,
    status: "COMPLETED",
  });

  return scan;
}

export async function getUserScans(userId) {
  return Scan.find({ userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .select("-__v");
}

export async function getUserScanById(userId, scanId) {
  return Scan.findOne({
    _id: scanId,
    userId,
  });
}
