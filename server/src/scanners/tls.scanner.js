
import tls from "node:tls";
import dns from "node:dns/promises";
import ipaddr from "ipaddr.js";

const TLS_TIMEOUT = 8000;

function createFinding(title, severity, description, evidence, recommendation) {
  return { title, severity, description, evidence, recommendation };
}

function emptyCertificate(error = "") {
  return {
    certificatePresent: false,
    authorized: false,
    hostnameValid: false,
    protocol: "",
    cipher: "",
    issuer: "",
    subject: "",
    validFrom: null,
    validTo: null,
    daysRemaining: null,
    fingerprint256: "",
    authorizationError: error,
  };
}

function isPublicAddress(address) {
  try {
    return ipaddr.process(address).range() === "unicast";
  } catch {
    return false;
  }
}

function inspectCertificate(hostname, address) {
  return new Promise((resolve) => {
    let completed = false;
    let timer;

    const finish = (result) => {
      if (completed) return;
      completed = true;
      clearTimeout(timer);
      resolve(result);
    };

    const socket = tls.connect({
      host: address,
      port: 443,
      servername: hostname,
      rejectUnauthorized: false,
      timeout: TLS_TIMEOUT,
    });

    timer = setTimeout(() => {
      socket.destroy();
      finish({
        certificate: emptyCertificate("TLS inspection timed out."),
        findings: [
          createFinding(
            "TLS Inspection Timeout",
            "MEDIUM",
            "The server did not complete its TLS handshake within the allowed time.",
            "TLS handshake timeout after 8 seconds.",
            "Check the server's HTTPS configuration and availability."
          ),
        ],
      });
    }, TLS_TIMEOUT);

    socket.once("secureConnect", () => {
      try {
        const cert = socket.getPeerCertificate();
        const protocol = socket.getProtocol() || "";
        const cipher = socket.getCipher()?.name || "";

        if (!cert || Object.keys(cert).length === 0) {
          socket.destroy();

          return finish({
            certificate: emptyCertificate("No certificate was provided."),
            findings: [
              createFinding(
                "TLS Certificate Missing",
                "HIGH",
                "The server did not provide a readable TLS certificate.",
                "No peer certificate was returned.",
                "Install and configure a valid TLS certificate."
              ),
            ],
          });
        }

        const hostnameError = tls.checkServerIdentity(hostname, cert);
        const validFrom = cert.valid_from ? new Date(cert.valid_from) : null;
        const validTo = cert.valid_to ? new Date(cert.valid_to) : null;
        const now = Date.now();

        const daysRemaining = validTo && !Number.isNaN(validTo.getTime())
          ? Math.floor((validTo.getTime() - now) / 86400000)
          : null;

        const certificate = {
          certificatePresent: true,
          authorized: socket.authorized,
          hostnameValid: !hostnameError,
          protocol,
          cipher,
          issuer: cert.issuer?.O || cert.issuer?.CN || "",
          subject: cert.subject?.CN || "",
          validFrom,
          validTo,
          daysRemaining,
          fingerprint256: cert.fingerprint256 || "",
          authorizationError: socket.authorizationError
            ? String(socket.authorizationError)
            : hostnameError?.message || "",
        };

        const findings = [];

        if (!socket.authorized) {
          findings.push(createFinding(
            "Untrusted TLS Certificate",
            "HIGH",
            "The certificate chain could not be verified as trusted.",
            String(socket.authorizationError || "Certificate authorization failed."),
            "Install a certificate issued by a trusted certificate authority and configure the complete certificate chain."
          ));
        }

        if (hostnameError) {
          findings.push(createFinding(
            "TLS Hostname Mismatch",
            "HIGH",
            "The certificate does not match the scanned hostname.",
            hostnameError.message,
            "Install a certificate that covers the scanned domain."
          ));
        }

        if (validTo && !Number.isNaN(validTo.getTime())) {
          if (daysRemaining < 0) {
            findings.push(createFinding(
              "Expired TLS Certificate",
              "CRITICAL",
              "The TLS certificate has expired.",
              `Expired on ${validTo.toISOString()}.`,
              "Renew and install the TLS certificate immediately."
            ));
          } else if (daysRemaining <= 7) {
            findings.push(createFinding(
              "TLS Certificate Expiring Soon",
              "HIGH",
              "The TLS certificate expires within seven days.",
              `${daysRemaining} days remaining.`,
              "Renew the certificate before its expiration date."
            ));
          } else if (daysRemaining <= 30) {
            findings.push(createFinding(
              "TLS Certificate Near Expiration",
              "MEDIUM",
              "The TLS certificate expires within 30 days.",
              `${daysRemaining} days remaining.`,
              "Schedule certificate renewal."
            ));
          }
        }

        if (protocol && protocol !== "TLSv1.2" && protocol !== "TLSv1.3") {
          findings.push(createFinding(
            "Outdated TLS Protocol",
            "HIGH",
            `The server negotiated ${protocol}.`,
            `Negotiated protocol: ${protocol}.`,
            "Disable outdated TLS versions and support TLS 1.2 or TLS 1.3."
          ));
        }

        socket.destroy();
        finish({ certificate, findings });
      } catch (error) {
        socket.destroy();
        finish({
          certificate: emptyCertificate(error.message),
          findings: [
            createFinding(
              "TLS Inspection Error",
              "MEDIUM",
              "The certificate was received but could not be fully inspected.",
              error.message,
              "Review the server's TLS configuration."
            ),
          ],
        });
      }
    });

    socket.once("error", (error) => {
      finish({
        certificate: emptyCertificate(error.message),
        findings: [
          createFinding(
            "TLS Inspection Failed",
            "MEDIUM",
            "A TLS connection could not be established with the target.",
            error.message,
            "Check HTTPS availability and the server's TLS configuration."
          ),
        ],
      });
    });
  });
}

export async function scanTls(targetInput) {
  const findings = [];

  try {
    const url = new URL(
      targetInput.startsWith("http")
        ? targetInput
        : `https://${targetInput}`
    );

    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      !hostname ||
      (url.port && url.port !== "443" && url.port !== "80")
    ) {
      throw new Error("Invalid or unsupported scan target.");
    }

    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname.endsWith(".test")
    ) {
      throw new Error("Local hostnames cannot be scanned.");
    }

    const records = await dns.lookup(hostname, { all: true, verbatim: true });

    if (!records.length || records.some((record) => !isPublicAddress(record.address))) {
      throw new Error("The target resolves to a non-public or restricted IP address.");
    }

    // Connect to the validated IP directly to reduce DNS rebinding risk.
    const result = await inspectCertificate(hostname, records[0].address);

    return result;
  } catch (error) {
    findings.push(createFinding(
      "TLS Inspection Failed",
      "MEDIUM",
      "The TLS certificate could not be inspected.",
      error.message,
      "Check the target's DNS records and HTTPS configuration."
    ));

    return {
      certificate: emptyCertificate(error.message),
      findings,
    };
  }
}
