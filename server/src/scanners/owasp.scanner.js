
const OWASP_CATEGORIES = [
  {
    id: "A01",
    name: "Broken Access Control",
    description:
      "Access control checks require authenticated or role-specific test cases.",
    patterns: [],
  },
  {
    id: "A02",
    name: "Cryptographic Failures",
    description:
      "Review of HTTPS, TLS and certificate-related findings.",
    patterns: [
      /https/i,
      /tls/i,
      /ssl/i,
      /certificate/i,
      /cryptograph/i,
      /hsts/i,
    ],
  },
  {
    id: "A03",
    name: "Injection",
    description:
      "Injection testing is not performed by this passive assessment.",
    patterns: [],
  },
  {
    id: "A04",
    name: "Insecure Design",
    description:
      "Business logic and architectural security require manual or application-specific tests.",
    patterns: [],
  },
  {
    id: "A05",
    name: "Security Misconfiguration",
    description:
      "Review of security headers, exposed configuration and potentially exposed services.",
    patterns: [
      /security header/i,
      /content security policy/i,
      /clickjacking/i,
      /x-content-type/i,
      /referrer policy/i,
      /server information disclosure/i,
      /x-powered-by/i,
      /technology information disclosure/i,
      /potentially exposed/i,
      /cors/i,
      /cookie/i,
      /misconfiguration/i,
    ],
  },
  {
    id: "A06",
    name: "Vulnerable and Outdated Components",
    description:
      "Component versions and dependency vulnerabilities are not comprehensively checked.",
    patterns: [
      /vulnerable component confirmed/i,
      /outdated component confirmed/i,
    ],
  },
  {
    id: "A07",
    name: "Identification and Authentication Failures",
    description:
      "Authentication and session weaknesses require dedicated application testing.",
    patterns: [],
  },
  {
    id: "A08",
    name: "Software and Data Integrity Failures",
    description:
      "Software supply chain and integrity controls are not tested by the current scanner.",
    patterns: [],
  },
  {
    id: "A09",
    name: "Security Logging and Monitoring Failures",
    description:
      "Application logging and alerting effectiveness are not tested by the current scanner.",
    patterns: [],
  },
  {
    id: "A10",
    name: "Server-Side Request Forgery",
    description:
      "Target application SSRF behavior requires dedicated application-specific testing.",
    patterns: [],
  },
];

function matchesCategory(finding, patterns) {
  if (!patterns.length) return false;

  // Match on the title only: descriptions can mention unrelated words
  // (for example "DNS-over-HTTPS").
  const text = finding.title || "";

  return patterns.some((pattern) => pattern.test(text));
}

export function scanOwasp(findings = []) {
  const categories = OWASP_CATEGORIES.map((category) => {
    const matchedFindings = findings.filter((finding) =>
      matchesCategory(finding, category.patterns)
    );

    return {
      id: category.id,
      name: category.name,
      status:
        matchedFindings.length > 0
          ? "OBSERVED_FINDINGS"
          : category.patterns.length > 0
            ? "NO_FINDINGS_FROM_AVAILABLE_CHECKS"
            : "NOT_ASSESSED",

      findingCount: matchedFindings.length,

      findings: matchedFindings.map((finding) => ({
        title: finding.title,
        severity: finding.severity,
        evidence: finding.evidence || "",
      })),

      coverageNote: category.description,
    };
  });

  const observedCount = categories.filter(
    (category) => category.status === "OBSERVED_FINDINGS"
  ).length;

  const assessedCount = categories.filter(
    (category) =>
      category.status !== "NOT_ASSESSED"
  ).length;

  return {
    framework: "OWASP Top 10",
    version: "2021",
    status: "COMPLETED",
    assessedCategories: assessedCount,
    totalCategories: categories.length,
    categoriesWithFindings: observedCount,
    categories,
    note:
      "This is an evidence-based mapping of the checks currently available in CyberShield. It is not a comprehensive OWASP vulnerability test. Categories marked NOT_ASSESSED were not tested.",
  };
}
