import PDFDocument from "pdfkit";

const COLORS = {
  accent: "#F25C2A",
  text: "#252A32",
  muted: "#68717D",
  line: "#D9DEE5",
  white: "#FFFFFF",
  dark: "#101318",
};

const PAGE = {
  left: 50,
  right: 50,
  top: 45,
  bottom: 70,
  contentBottom: 755,
};

function safe(value, fallback = "Not available") {
  if (value === undefined || value === null || value === "") return fallback;

  if (typeof value === "boolean") return value ? "Yes" : "No";

  if (Array.isArray(value)) {
    return value.length ? value.map((item) => safe(item, "")).filter(Boolean).join(", ") : fallback;
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }

  return String(value);
}

function formatDate(value) {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return safe(value);

  return date.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }) + " UTC";
}

function severityColor(severity) {
  switch (String(severity || "").toUpperCase()) {
    case "CRITICAL": return "#B42318";
    case "HIGH": return "#D92D20";
    case "MEDIUM": return "#DC8B16";
    case "LOW": return "#2563EB";
    case "SECURE": return "#16803C";
    default: return COLORS.muted;
  }
}

function ensureSpace(doc, required = 45) {
  if (doc.y + required > PAGE.contentBottom) {
    doc.addPage();
  }
}

function addSectionTitle(doc, title) {
  ensureSpace(doc, 45);

  doc.moveDown(0.5);
  doc
    .fillColor(COLORS.accent)
    .font("Helvetica-Bold")
    .fontSize(13)
    .text(title, { width: 495 });

  const lineY = doc.y + 4;
  doc
    .strokeColor(COLORS.line)
    .lineWidth(0.8)
    .moveTo(PAGE.left, lineY)
    .lineTo(545, lineY)
    .stroke();

  doc.y = lineY + 12;
}

function addField(doc, label, value) {
  const rendered = safe(value);
  ensureSpace(doc, 30);

  doc
    .fillColor(COLORS.text)
    .font("Helvetica-Bold")
    .fontSize(9)
    .text(`${label}:`, { continued: true });

  doc
    .fillColor(COLORS.muted)
    .font("Helvetica")
    .fontSize(9)
    .text(` ${rendered}`, {
      width: 495,
      lineGap: 2,
    });
}

function addParagraph(doc, text, options = {}) {
  if (!text) return;

  doc
    .fillColor(options.color || COLORS.muted)
    .font(options.bold ? "Helvetica-Bold" : "Helvetica")
    .fontSize(options.size || 9)
    .text(String(text), {
      width: 495,
      lineGap: 2,
      paragraphGap: options.paragraphGap || 3,
    });
}

function addFinding(doc, finding, index) {
  ensureSpace(doc, 115);

  doc
    .fillColor(COLORS.text)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(`${index + 1}. ${safe(finding.title, "Untitled finding")}`, {
      width: 495,
    });

  doc
    .fillColor(severityColor(finding.severity))
    .font("Helvetica-Bold")
    .fontSize(9)
    .text(`Severity: ${safe(finding.severity)}${finding.cvss?.score != null ? ` | CVSS: ${finding.cvss.score}/10` : ""}`);

  if (finding.description) {
    addParagraph(doc, `Description: ${safe(finding.description)}`, { color: COLORS.text });
  }

  if (finding.evidence) {
    addParagraph(doc, `Evidence: ${safe(finding.evidence)}`);
  }

  if (finding.recommendation) {
    addParagraph(doc, `Recommendation: ${safe(finding.recommendation)}`, { color: COLORS.text });
  }

  const cvss = finding.cvss || {};
  if (cvss.vector) addParagraph(doc, `CVSS Vector: ${safe(cvss.vector)}`);

  const mitre = finding.mitre || {};
  if (mitre.status === "MAPPED" || mitre.techniqueId) {
    addParagraph(
      doc,
      `MITRE ATT&CK: ${safe(mitre.techniqueId)} - ${safe(mitre.techniqueName)} | Tactic: ${safe(mitre.tactic)} | Confidence: ${safe(mitre.confidence)}`,
    );
    if (mitre.rationale) addParagraph(doc, `Mapping rationale: ${safe(mitre.rationale)}`);
  } else if (mitre.status === "NOT_MAPPED") {
    addParagraph(doc, "MITRE ATT&CK: No sufficiently supported technique mapping identified.");
  }

  doc.moveDown(0.65);
}

function addDnsSection(doc, dns) {
  addSectionTitle(doc, "DNS SECURITY ASSESSMENT");

  if (!dns || typeof dns !== "object") {
    addParagraph(doc, "DNS assessment data was not saved with this scan.");
    return;
  }

  addField(doc, "Domain", dns.domain || dns.target);
  addField(doc, "Assessment Status", dns.status);
  const list = (items, format) =>
    items?.length ? items.map(format).join("; ") : "None found";

  addField(doc, "DNSSEC", dns.dnssec?.status);
  addField(doc, "MX Records", list(dns.mx?.records, (r) => `${r.priority} ${r.exchange}`));
  addField(doc, "SPF Status", dns.spf?.status);
  addField(doc, "SPF Record", list(dns.spf?.records, String));
  addField(doc, "DMARC Status", dns.dmarc?.status);
  addField(doc, "DMARC Record", list(dns.dmarc?.records, String));
  addField(doc, "DKIM", dns.dkim?.status);
  addField(doc, "CAA Records", list(dns.caa?.records, (r) =>
    ["issue", "issuewild", "iodef"]
      .filter((key) => r[key])
      .map((key) => `${key} ${r[key]}`)
      .join(", ")));
  addField(doc, "DNS Assessment Notes", dns.note || dns.errorMessage);

  const dnsFindings = Array.isArray(dns.findings) ? dns.findings : [];
  if (dnsFindings.length) {
    doc.moveDown(0.3);
    addParagraph(doc, "DNS Findings:", { bold: true, color: COLORS.text });
    dnsFindings.forEach((item, index) => {
      addParagraph(
        doc,
        `${index + 1}. ${safe(item.title)} | Severity: ${safe(item.severity)} | ${safe(item.evidence || item.description)}`,
      );
      if (item.recommendation) addParagraph(doc, `Recommendation: ${safe(item.recommendation)}`);
    });
  } else {
    addParagraph(doc, "No separate DNS findings were saved, or the DNS result contains record data only.");
  }
}

function addOwaspSection(doc, owasp) {
  addSectionTitle(doc, "OWASP TOP 10 (2021) COVERAGE");

  if (!owasp || typeof owasp !== "object") {
    addParagraph(doc, "OWASP category mapping was not saved with this scan.");
    return;
  }

  addField(doc, "Framework", owasp.framework);
  addField(doc, "Version", owasp.version);
  addField(doc, "Assessment Status", owasp.status);
  addField(doc, "Categories Assessed", `${owasp.assessedCategories ?? 0} / ${owasp.totalCategories ?? 10}`);
  addField(doc, "Categories with Findings", owasp.categoriesWithFindings);

  const categories = Array.isArray(owasp.categories) ? owasp.categories : [];
  if (!categories.length) {
    addParagraph(doc, "No OWASP category details were stored.");
    return;
  }

  doc.moveDown(0.3);
  categories.forEach((category) => {
    ensureSpace(doc, 45);
    doc
      .fillColor(COLORS.text)
      .font("Helvetica-Bold")
      .fontSize(9)
      .text(`${safe(category.id)} - ${safe(category.name)} | ${safe(category.status)} | Findings: ${category.findingCount ?? 0}`, {
        width: 495,
      });

    if (category.coverageNote) {
      addParagraph(doc, `Coverage: ${safe(category.coverageNote)}`);
    }

    const matched = Array.isArray(category.findings) ? category.findings : [];
    matched.forEach((item) => {
      addParagraph(doc, `• ${safe(item.title)} (${safe(item.severity)}) - ${safe(item.evidence)}`);
    });
    doc.moveDown(0.25);
  });

  if (owasp.note) addParagraph(doc, `Important limitation: ${safe(owasp.note)}`);
}

function addNetworkSection(doc, network) {
  addSectionTitle(doc, "NETWORK PORT ASSESSMENT");

  const result = network || {};
  const openPorts = Array.isArray(result.openPorts) ? result.openPorts : [];
  const scannedPorts = Array.isArray(result.scannedPorts) ? result.scannedPorts : [];

  addField(doc, "Network Scan Status", result.status);
  addField(doc, "Scanned Host", result.scannedHost);
  addField(doc, "Ports Checked", scannedPorts.length);
  addField(doc, "Open Ports Found", result.openPortCount ?? openPorts.length);

  if (result.errorMessage) addField(doc, "Network Scan Note", result.errorMessage);

  if (!openPorts.length) {
    addParagraph(
      doc,
      result.status === "COMPLETED"
        ? "No open ports were detected among the predefined ports checked."
        : "No port results are available.",
    );
    return;
  }

  openPorts.forEach((item) => {
    addParagraph(
      doc,
      `TCP ${safe(item.port)} - ${safe(item.service, "Unknown service")} | State: ${safe(item.state)} | Protocol: ${safe(item.protocol)}`,
      { color: COLORS.text },
    );
  });
}

export function generateScanReport(scan, user) {
  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: PAGE.top,
      bottom: PAGE.bottom,
      left: PAGE.left,
      right: PAGE.right,
    },
    bufferPages: true,
    info: {
      Title: "CyberShield Security Assessment Report",
      Author: "CyberShield",
      Subject: "Website Security Configuration and Risk Assessment",
    },
  });

  // Cover/report heading
  doc
    .fillColor(COLORS.accent)
    .font("Helvetica-Bold")
    .fontSize(25)
    .text("CYBERSHIELD");

  doc
    .fillColor(COLORS.text)
    .font("Helvetica-Bold")
    .fontSize(16)
    .text("Website Security Assessment Report");

  doc
    .fillColor(COLORS.muted)
    .font("Helvetica")
    .fontSize(9)
    .text("Automated website configuration, TLS, DNS and limited network assessment");

  addSectionTitle(doc, "REPORT INFORMATION");
  addField(doc, "Report ID", scan._id);
  addField(doc, "Generated", formatDate(new Date()));
  addField(doc, "Scan Date", formatDate(scan.createdAt));
  addField(doc, "Prepared For", user?.fullName || "Authenticated User");
  addField(doc, "Target", scan.target);
  addField(doc, "Final URL", scan.finalUrl);
  addField(doc, "Scan Status", scan.status);

  addSectionTitle(doc, "SECURITY RISK OVERVIEW");
  doc
    .fillColor(severityColor(scan.riskLevel))
    .font("Helvetica-Bold")
    .fontSize(30)
    .text(`${scan.riskScore ?? 0}/100`);

  doc
    .fillColor(severityColor(scan.riskLevel))
    .font("Helvetica-Bold")
    .fontSize(12)
    .text(`Risk Level: ${safe(scan.riskLevel)}`);

  addParagraph(
    doc,
    "The score summarizes findings produced by CyberShield's implemented checks. It is not a guarantee that the target is secure or insecure.",
  );

  addSectionTitle(doc, "WEBSITE SECURITY DETAILS");
  addField(doc, "HTTP Status", scan.httpStatus);
  addField(doc, "HTTPS Available", scan.httpsAvailable);
  addField(doc, "Server Header", scan.server);
  addField(doc, "Scan Duration", scan.scanDuration != null ? `${scan.scanDuration} ms` : null);

  addSectionTitle(doc, "TLS CERTIFICATE ANALYSIS");
  const tls = scan.tls || {};
  addField(doc, "Certificate Present", tls.certificatePresent);
  addField(doc, "Certificate Trusted", tls.authorized);
  addField(doc, "Hostname Valid", tls.hostnameValid);
  addField(doc, "TLS Protocol", tls.protocol);
  addField(doc, "Cipher", tls.cipher);
  addField(doc, "Issuer", tls.issuer);
  addField(doc, "Subject", tls.subject);
  addField(doc, "Valid From", formatDate(tls.validFrom));
  addField(doc, "Valid Until", formatDate(tls.validTo));
  addField(doc, "Days Remaining", tls.daysRemaining);
  addField(doc, "Certificate Fingerprint", tls.fingerprint256);

  addDnsSection(doc, scan.dns);
  addNetworkSection(doc, scan.network);
  addOwaspSection(doc, scan.owasp);

  const findings = Array.isArray(scan.findings) ? scan.findings : [];
  const counts = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0,
  };

  findings.forEach((finding) => {
    const severity = String(finding.severity || "INFO").toUpperCase();
    if (Object.hasOwn(counts, severity)) counts[severity]++;
  });

  addSectionTitle(doc, "FINDINGS SUMMARY");
  addField(doc, "Total Findings", findings.length);
  Object.entries(counts).forEach(([severity, count]) => addField(doc, severity, count));

  addSectionTitle(doc, "DETAILED SECURITY FINDINGS");
  if (!findings.length) {
    addParagraph(doc, "No security findings were recorded for this scan.");
  } else {
    findings.forEach((finding, index) => addFinding(doc, finding, index));
  }

  addSectionTitle(doc, "ASSESSMENT SCOPE AND LIMITATIONS");
  addParagraph(
    doc,
    "This report reflects the results recorded during this specific assessment. CyberShield checks website response information and selected security headers, inspects TLS certificate details, performs DNS record checks such as SPF, DMARC, DKIM selector checks, DNSSEC, CAA and MX where supported, and performs a limited TCP port assessment of validated public IP addresses using Nmap.",
  );
  addParagraph(
    doc,
    "OWASP Top 10 (2021) results are evidence-based category associations for the checks available in this application. Categories marked NOT_ASSESSED were not tested. MITRE ATT&CK entries are limited contextual mappings of findings and do not prove exploitation or attacker activity. CVSS values are scoring estimates for findings supported by the available evidence.",
  );
  addParagraph(
    doc,
    "Only a predefined list of TCP ports is checked. An open port does not automatically mean a service is vulnerable. This assessment does not perform a full penetration test, authenticated application testing, injection testing, source-code analysis, dependency auditing, or a comprehensive vulnerability scan. Results should be reviewed by a qualified security professional. Only systems for which scanning authorization has been granted should be assessed.",
  );

  // Add a footer to every generated page. Keep footer outside the content margin.
 // Add footer to existing pages without triggering automatic page breaks.
const range = doc.bufferedPageRange();

for (
  let pageIndex = range.start;
  pageIndex < range.start + range.count;
  pageIndex++
) {
  doc.switchToPage(pageIndex);

  const originalBottomMargin = doc.page.margins.bottom;

  // Temporarily allow footer rendering in the bottom margin.
  doc.page.margins.bottom = 0;

  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text(
      `CyberShield | Confidential Security Assessment | Page ${
        pageIndex + 1
      } of ${range.count}`,
      PAGE.left,
      805,
      {
        width: 495,
        align: "center",
        lineBreak: false,
      },
    );

  doc.page.margins.bottom = originalBottomMargin;
}

doc.end();
return doc;
}
