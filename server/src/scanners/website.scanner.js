import http from "node:http";
import https from "node:https";
import dns from "node:dns/promises";
import net from "node:net";
import ipaddr from "ipaddr.js";

const REQUEST_TIMEOUT = 8000;
const MAX_REDIRECTS = 3;

function scannerInputError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function isPublicAddress(address) {
  try {
    const parsed = ipaddr.process(address);

    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

export async function validateTarget(input) {
  let url;

  try {
    url = new URL(input);
  } catch {
    throw scannerInputError("Invalid website URL.");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw scannerInputError("Only HTTP and HTTPS websites are supported.");
  }

  if (url.username || url.password) {
    throw scannerInputError("URLs containing credentials are not allowed.");
  }

  if (url.port) {
    const allowedPort =
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443");

    if (!allowedPort) {
      throw scannerInputError("Only standard website ports 80 and 443 are allowed.");
    }
  }

  const hostname = url.hostname
  .toLowerCase()
  .replace(/\.$/, "");

const blockedHostnames = [
  "localhost",
  "localhost.localdomain",
];

const isBlockedHostname =
  blockedHostnames.includes(hostname) ||
  hostname.endsWith(".localhost") ||
  hostname.endsWith(".local") ||
  hostname.endsWith(".internal") ||
  hostname.endsWith(".test");

if (isBlockedHostname) {
  throw scannerInputError(
    "Private or local network targets are not allowed."
  );
}

  if (net.isIP(hostname)) {
    throw scannerInputError("Direct IP address scanning is not allowed.");
  }

  const records = await dns.lookup(hostname, {
    all: true,
    verbatim: true,
  });

  if (!records.length) {
    throw scannerInputError("Website DNS resolution failed.");
  }

  for (const record of records) {
    if (!isPublicAddress(record.address)) {
      throw scannerInputError("Website resolves to a non-public IP address.");
    }
  }

  // Scan the website origin only, not arbitrary user-supplied paths.
  url.pathname = "/";
  url.search = "";
  url.hash = "";

  return {
    url,
    records,
  };
}

function makeRequest(url, records) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;

    // Pin the request to the IP addresses we already validated.
    // This prevents a second DNS lookup from redirecting the request
    // to a private IP address.
    const pinnedLookup = (_hostname, options, callback) => {
      if (options?.all) {
        callback(null, records);
      } else {
        callback(
          null,
          records[0].address,
          records[0].family
        );
      }
    };

    const request = client.request(
      url,
      {
        method: "GET",
        timeout: REQUEST_TIMEOUT,
        headers: {
          "User-Agent": "CyberShield-Security-Scanner/1.0",
          Accept: "text/html,application/xhtml+xml,*/*",
          Connection: "close",
        },
        lookup: pinnedLookup,
        maxHeaderSize: 16 * 1024,
      },
      (response) => {
        const result = {
          statusCode: response.statusCode || 0,
          headers: response.headers,
          finalUrl: url.toString(),
          tlsAuthorized:
            url.protocol === "https:"
              ? response.socket.authorized
              : false,
          tlsVersion:
            url.protocol === "https:"
              ? response.socket.getProtocol?.() || ""
              : "",
        };

        response.resume();
        response.on("error", () => {});

        resolve(result);

        // We only need response headers; do not download the page.
        response.destroy();
      }
    );

    request.on("timeout", () => {
      request.destroy(new Error("Website request timed out."));
    });

    request.on("error", reject);

    request.end();
  });
}

async function requestWithRedirects(initialUrl) {
  let currentUrl = initialUrl;

  for (let count = 0; count <= MAX_REDIRECTS; count++) {
    const { url, records } = await validateTarget(
      currentUrl.toString()
    );

    const response = await makeRequest(url, records);

    const location = response.headers.location;

    const redirectStatuses = [301, 302, 303, 307, 308];

    if (
      !redirectStatuses.includes(response.statusCode) ||
      !location
    ) {
      return response;
    }

    if (count === MAX_REDIRECTS) {
      throw scannerInputError("Maximum redirect limit reached.");
    }

    const nextUrl = new URL(location, url);

    if (nextUrl.hostname.toLowerCase() !== url.hostname.toLowerCase()) {
      throw scannerInputError("Cross-domain redirects are blocked.");
    }

    currentUrl = nextUrl;
  }

  throw new Error("Unable to complete website request.");
}

function createFinding(
  title,
  severity,
  description,
  evidence,
  recommendation
) {
  return {
    title,
    severity,
    description,
    evidence,
    recommendation,
  };
}

function analyzeHeaders(response) {
  const findings = [];
  const headers = response.headers;

  const hasCsp = Boolean(headers["content-security-policy"]);
  const csp = headers["content-security-policy"] || "";

  if (!response.finalUrl.startsWith("https://")) {
    findings.push(
      createFinding(
        "HTTPS Not Available",
        "HIGH",
        "The website was accessed without HTTPS.",
        `Final URL: ${response.finalUrl}`,
        "Enable HTTPS with a valid TLS certificate and redirect HTTP traffic to HTTPS."
      )
    );
  }

  if (
    response.finalUrl.startsWith("https://") &&
    !headers["strict-transport-security"]
  ) {
    findings.push(
      createFinding(
        "Missing HSTS Header",
        "MEDIUM",
        "The website does not return a Strict-Transport-Security header.",
        "Strict-Transport-Security header not found.",
        "Configure HSTS after confirming HTTPS works correctly across the website."
      )
    );
  }

  if (!hasCsp) {
    findings.push(
      createFinding(
        "Missing Content Security Policy",
        "MEDIUM",
        "No Content-Security-Policy header was detected.",
        "Content-Security-Policy header not found.",
        "Define a Content Security Policy that restricts trusted content sources."
      )
    );
  }

  if (!headers["x-content-type-options"]) {
    findings.push(
      createFinding(
        "Missing X-Content-Type-Options",
        "LOW",
        "The website does not explicitly prevent MIME-type sniffing.",
        "X-Content-Type-Options header not found.",
        "Set X-Content-Type-Options: nosniff."
      )
    );
  } else if (
    headers["x-content-type-options"].toLowerCase() !== "nosniff"
  ) {
    findings.push(
      createFinding(
        "Incorrect X-Content-Type-Options",
        "LOW",
        "The header is present but does not use the expected nosniff value.",
        `Received: ${headers["x-content-type-options"]}`,
        "Set X-Content-Type-Options: nosniff."
      )
    );
  }

  if (
    !headers["x-frame-options"] &&
    !csp.toLowerCase().includes("frame-ancestors")
  ) {
    findings.push(
      createFinding(
        "Missing Clickjacking Protection",
        "LOW",
        "No X-Frame-Options header or CSP frame-ancestors directive was detected.",
        "Neither protection was found in the response headers.",
        "Configure X-Frame-Options or a suitable CSP frame-ancestors directive."
      )
    );
  }

  if (!headers["referrer-policy"]) {
    findings.push(
      createFinding(
        "Missing Referrer Policy",
        "LOW",
        "The website does not specify a Referrer-Policy header.",
        "Referrer-Policy header not found.",
        "Configure a suitable Referrer-Policy, such as strict-origin-when-cross-origin."
      )
    );
  }

  if (headers["server"]) {
    findings.push(
      createFinding(
        "Server Information Disclosure",
        "LOW",
        "The response exposes its server software information.",
        `Server: ${headers["server"]}`,
        "Consider removing or minimizing the Server response header."
      )
    );
  }

  if (headers["x-powered-by"]) {
    findings.push(
      createFinding(
        "Technology Information Disclosure",
        "LOW",
        "The response exposes its backend technology.",
        `X-Powered-By: ${headers["x-powered-by"]}`,
        "Remove the X-Powered-By response header."
      )
    );
  }

  return findings;
}

export function calculateRisk(findings) {
  const weights = {
    CRITICAL: 40,
    HIGH: 25,
    MEDIUM: 10,
    LOW: 3,
    INFO: 0,
  };

  const score = Math.min(
    100,
    findings.reduce(
      (total, finding) =>
        total + (weights[finding.severity] || 0),
      0
    )
  );

  let level = "SECURE";

  if (score >= 70) level = "CRITICAL";
  else if (score >= 40) level = "HIGH";
  else if (score >= 20) level = "MEDIUM";
  else if (score > 0) level = "LOW";

  return { score, level };
}
export async function scanWebsite(target) {
  const startedAt = Date.now();

  const validated = await validateTarget(target);

  // Prefer HTTPS, even if the user entered an HTTP URL.
  const httpsUrl = new URL(validated.url);
  httpsUrl.protocol = "https:";

  let response;
  let httpsError = "";

  try {
    response = await requestWithRedirects(httpsUrl);
  } catch (error) {
    httpsError = error.message;
  }

  if (!response) {
    const httpUrl = new URL(validated.url);
    httpUrl.protocol = "http:";

    response = await requestWithRedirects(httpUrl);
  }

  const findings = analyzeHeaders(response);

  if (httpsError) {
    findings.push(
      createFinding(
        "HTTPS Connection Failed",
        "HIGH",
        "CyberShield could not establish a valid HTTPS connection.",
        httpsError,
        "Check the TLS certificate, HTTPS configuration, and server availability."
      )
    );
  }

  const risk = calculateRisk(findings);

  return {
    target: validated.url.origin,
    finalUrl: response.finalUrl,
    httpStatus: response.statusCode,
    httpsAvailable:
      response.finalUrl.startsWith("https://") &&
      response.tlsAuthorized,
    server: response.headers.server || "",
    scanDuration: Date.now() - startedAt,
    resolvedAddresses: validated.records,
    riskScore: risk.score,
    riskLevel: risk.level,
    findings,
    
  };
}