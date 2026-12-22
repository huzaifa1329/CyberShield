
import dns from "node:dns/promises";

const DNS_TIMEOUT = 5000;

const DKIM_SELECTORS = [
  "default",
  "google",
  "selector1",
  "selector2",
  "s1",
  "s2",
  "k1",
  "dkim",
  "mail",
  "smtp",
  "mandrill",
  "protonmail",
  "protonmail2",
  "zoho",
];

function withTimeout(promise, timeout = DNS_TIMEOUT) {
  let timer;

  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error("DNS query timed out.")),
        timeout
      );
    }),
  ]).finally(() => clearTimeout(timer));
}

async function resolveSafely(resolver) {
  try {
    const records = await withTimeout(resolver());

    return {
      records,
      error: "",
    };
  } catch (error) {
    const noRecordCodes = [
      "ENODATA",
      "ENOTFOUND",
      "ENODOMAIN",
    ];

    if (noRecordCodes.includes(error.code)) {
      return {
        records: [],
        error: "",
      };
    }

    return {
      records: [],
      error: error.message || "DNS lookup failed.",
    };
  }
}

function flattenTxt(records) {
  return records.map((record) => record.join(""));
}

function createFinding({
  title,
  severity,
  description,
  evidence,
  recommendation,
}) {
  return {
    title,
    severity,
    description,
    evidence,
    recommendation,
  };
}

async function checkDnssec(hostname) {
  try {
    // Fixed public DNS-over-HTTPS endpoint.
    // The target hostname is a DNS query parameter, not a URL to fetch.
    const query = new URL(
      "https://cloudflare-dns.com/dns-query"
    );

    query.searchParams.set("name", hostname);
    query.searchParams.set("type", "A");
    query.searchParams.set("do", "true");

    const response = await fetch(query, {
      method: "GET",
      headers: {
        Accept: "application/dns-json",
      },
      signal: AbortSignal.timeout(DNS_TIMEOUT),
    });

    if (!response.ok) {
      throw new Error(
        `DNS-over-HTTPS returned HTTP ${response.status}.`
      );
    }

    const data = await response.json();

    if (data.AD === true) {
      return {
        status: "VALIDATED",
        description:
          "The DNS response was marked as authenticated by the validating resolver.",
        errorMessage: "",
      };
    }

    return {
      status: "NOT_VALIDATED",
      description:
        "The validating resolver did not mark this response as DNSSEC-authenticated. This does not by itself prove that DNSSEC is absent.",
      errorMessage: "",
    };
  } catch (error) {
    return {
      status: "ERROR",
      description:
        "DNSSEC validation status could not be retrieved.",
      errorMessage: error.message || "DNSSEC lookup failed.",
    };
  }
}

function analyseSpf(txtRecords, findings) {
  const spfRecords = txtRecords.filter((record) =>
    /^v=spf1(?:\s|$)/i.test(record.trim())
  );

  if (spfRecords.length === 0) {
    findings.push(
      createFinding({
        title: "SPF Record Not Found",
        severity: "MEDIUM",
        description:
          "No SPF TXT record was found for the scanned hostname. SPF helps domain owners specify which mail servers are permitted to send email on their behalf.",
        evidence:
          "No TXT record beginning with v=spf1 was returned.",
        recommendation:
          "If this domain sends email, publish an SPF record that identifies its authorised sending services.",
      })
    );

    return {
      status: "NOT_FOUND",
      records: [],
    };
  }

  if (spfRecords.length > 1) {
    findings.push(
      createFinding({
        title: "Multiple SPF Records Detected",
        severity: "MEDIUM",
        description:
          "More than one SPF record was found. Multiple SPF records can cause SPF evaluation to return a permanent error.",
        evidence: `${spfRecords.length} SPF records were returned.`,
        recommendation:
          "Consolidate the sending policies into one valid SPF record.",
      })
    );
  }

  const permissiveRecord = spfRecords.find((record) =>
    /\+all(?:\s|$)/i.test(record)
  );

  if (permissiveRecord) {
    findings.push(
      createFinding({
        title: "Permissive SPF Policy Detected",
        severity: "HIGH",
        description:
          "An SPF record uses +all, which permits any sending host to pass the SPF mechanism.",
        evidence: permissiveRecord,
        recommendation:
          "Replace the permissive policy with a record that authorises only legitimate sending services.",
      })
    );
  }

  return {
    status: "FOUND",
    records: spfRecords,
  };
}

function analyseDmarc(txtRecords, findings) {
  const dmarcRecords = txtRecords.filter((record) =>
    /^v=DMARC1(?:\s|;|$)/i.test(record.trim())
  );

  if (dmarcRecords.length === 0) {
    findings.push(
      createFinding({
        title: "DMARC Record Not Found",
        severity: "MEDIUM",
        description:
          "No DMARC TXT record was found at the scanned hostname's _dmarc subdomain.",
        evidence:
          "No TXT record beginning with v=DMARC1 was returned.",
        recommendation:
          "If the domain handles email, publish a DMARC policy and configure reporting to monitor email authentication.",
      })
    );

    return {
      status: "NOT_FOUND",
      records: [],
      policy: "",
    };
  }

  if (dmarcRecords.length > 1) {
    findings.push(
      createFinding({
        title: "Multiple DMARC Records Detected",
        severity: "MEDIUM",
        description:
          "More than one DMARC record was returned. Multiple DMARC records can cause policy evaluation problems.",
        evidence: `${dmarcRecords.length} DMARC records were returned.`,
        recommendation:
          "Maintain one valid DMARC record at the appropriate domain level.",
      })
    );
  }

  const policyMatch = dmarcRecords[0].match(
    /(?:^|;)\s*p\s*=\s*(none|quarantine|reject)\b/i
  );

  const policy = policyMatch
    ? policyMatch[1].toLowerCase()
    : "";

  if (policy === "none") {
    findings.push(
      createFinding({
        title: "DMARC Monitoring-Only Policy",
        severity: "LOW",
        description:
          "The DMARC policy is set to p=none. This provides monitoring but does not ask receiving mail servers to quarantine or reject messages that fail DMARC.",
        evidence: dmarcRecords[0],
        recommendation:
          "Review DMARC reports and consider moving to quarantine or reject after legitimate email sources are correctly configured.",
      })
    );
  }

  if (!policy) {
    findings.push(
      createFinding({
        title: "DMARC Policy Could Not Be Identified",
        severity: "LOW",
        description:
          "A DMARC record was found, but a recognised p= policy value could not be identified.",
        evidence: dmarcRecords[0],
        recommendation:
          "Review the DMARC syntax and ensure that the record contains a valid policy.",
      })
    );
  }

  return {
    status: "FOUND",
    records: dmarcRecords,
    policy,
  };
}

async function checkDkim(hostname) {
  const results = await Promise.all(
    DKIM_SELECTORS.map(async (selector) => {
      const recordName =
        `${selector}._domainkey.${hostname}`;

      const result = await resolveSafely(() =>
        dns.resolveTxt(recordName)
      );

      const txtRecords = flattenTxt(result.records);

      const dkimRecords = txtRecords.filter((record) =>
        /(?:^|;)\s*v\s*=\s*DKIM1(?:;|$)/i.test(record)
      );

      return {
        selector,
        status: dkimRecords.length > 0 ? "FOUND" : "NOT_FOUND",
        records: dkimRecords,
        errorMessage: result.error,
      };
    })
  );

  const discovered = results.filter(
    (item) => item.status === "FOUND"
  );

  const errors = results.filter(
    (item) => item.errorMessage
  );

  return {
    status:
      discovered.length > 0
        ? "FOUND"
        : errors.length === results.length
          ? "ERROR"
          : "NOT_VERIFIED",
    checkedSelectors: DKIM_SELECTORS,
    discoveredSelectors: discovered.map(
      (item) => item.selector
    ),
    records: discovered,
    errorCount: errors.length,
  };
}

export async function scanDns(target) {
  const hostname = new URL(target).hostname
    .replace(/^\[|\]$/g, "")
    .toLowerCase();

  const findings = [];

  const [
    txtResult,
    dmarcResult,
    caaResult,
    mxResult,
    dnssecResult,
    dkimResult,
  ] = await Promise.all([
    resolveSafely(() => dns.resolveTxt(hostname)),
    resolveSafely(() =>
      dns.resolveTxt(`_dmarc.${hostname}`)
    ),
    resolveSafely(() => dns.resolveCaa(hostname)),
    resolveSafely(() => dns.resolveMx(hostname)),
    checkDnssec(hostname),
    checkDkim(hostname),
  ]);

  const txtRecords = flattenTxt(txtResult.records);
  const dmarcRecords = flattenTxt(dmarcResult.records);

  const spf = analyseSpf(txtRecords, findings);
  const dmarc = analyseDmarc(dmarcRecords, findings);

  const caa = caaResult.records.map((record) => ({
    critical: record.critical,
    issue: record.issue || "",
    issuewild: record.issuewild || "",
    iodef: record.iodef || "",
  }));

  if (caa.length === 0 && !caaResult.error) {
    findings.push(
      createFinding({
        title: "CAA Record Not Found",
        severity: "LOW",
        description:
          "No CAA record was returned for the scanned hostname. CAA records allow domain owners to specify which certificate authorities may issue certificates for a domain.",
        evidence:
          "The DNS CAA lookup returned no records.",
        recommendation:
          "Consider publishing CAA records to restrict certificate issuance to your approved certificate authorities.",
      })
    );
  }

  if (dnssecResult.status === "NOT_VALIDATED") {
    findings.push(
      createFinding({
        title: "DNSSEC Authentication Not Confirmed",
        severity: "INFO",
        description:
          "The DNS-over-HTTPS response was not marked as DNSSEC-authenticated. This result alone does not prove that DNSSEC is disabled or misconfigured.",
        evidence: dnssecResult.description,
        recommendation:
          "Review DNSSEC configuration with the domain's DNS provider if authenticated DNS responses are required.",
      })
    );
  }

  const errors = [
    txtResult.error,
    dmarcResult.error,
    caaResult.error,
    mxResult.error,
    dnssecResult.errorMessage,
  ].filter(Boolean);

  const status =
    errors.length > 0 || dkimResult.errorCount > 0
    ? "PARTIAL"
    : "COMPLETED";

  return {
    status,
    domain: hostname,

    spf,

    dmarc,

    dkim: dkimResult,

    dnssec: dnssecResult,

    caa: {
      status: caa.length > 0 ? "FOUND" : "NOT_FOUND",
      records: caa,
    },

    mx: {
      status:
        mxResult.records.length > 0
          ? "FOUND"
          : "NOT_FOUND",
      records: mxResult.records.map((record) => ({
        priority: record.priority,
        exchange: record.exchange,
      })),
    },

    findings,

    errorMessage: errors.join(" | "),
  };
}
