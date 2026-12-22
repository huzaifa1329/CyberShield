
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ScanSearch,
  AlertTriangle,
  Download,
  ExternalLink,
  RefreshCw,
  LockKeyhole,
  Globe,
} from "lucide-react";
import api from "../api/client";

const severityColors = {
  CRITICAL: "text-red-400 border-red-500/30 bg-red-500/10",
  HIGH: "text-orange-400 border-orange-500/30 bg-orange-500/10",
  MEDIUM: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
  LOW: "text-blue-400 border-blue-500/30 bg-blue-500/10",
  INFO: "text-gray-400 border-gray-500/30 bg-gray-500/10",
};

const riskColors = {
  CRITICAL: "text-red-400",
  HIGH: "text-orange-400",
  MEDIUM: "text-yellow-400",
  LOW: "text-blue-400",
  SECURE: "text-green-400",
};

function normalizeTarget(value) {
  let input = value.trim();

  if (!/^https?:\/\//i.test(input)) {
    input = `https://${input}`;
  }

  let parsed;

  try {
    parsed = new URL(input);
  } catch {
    throw new Error("Please enter a valid website URL.");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS websites are supported.");
  }

  if (!parsed.hostname || parsed.username || parsed.password) {
    throw new Error("Please enter a valid public website URL.");
  }

  return parsed.toString();
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0 border-b border-[#2a323e] pb-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-all text-sm font-medium text-gray-200">
        {value === undefined || value === null || value === ""
          ? "Not available"
          : String(value)}
      </p>
    </div>
  );
}

export default function Scanner() {
  const [target, setTarget] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [scan, setScan] = useState(null);

  const scanLock = useRef(false);
  const [authorizationConfirmed, setAuthorizationConfirmed] = useState(false);

  async function handleScan(event) {
    event.preventDefault();
    if (!authorizationConfirmed) {
  setError("Please confirm that you have permission to scan this website.");
  return;
}

    if (scanLock.current) return;

    let normalizedTarget;

    try {
      normalizedTarget = normalizeTarget(target);
    } catch (err) {
      setError(err.message);
      return;
    }

    scanLock.current = true;
    setLoading(true);
    setError("");
    setScan(null);

    try {
      const response = await api.post("/scans", {
         target: normalizedTarget,
         authorizationConfirmed: true,
      });

      const result = response.data.data;

      if (!result || !result._id) {
        throw new Error("Invalid scan response received from server.");
      }

      setScan(result);
      setTarget(normalizedTarget);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to complete security assessment."
      );
    } finally {
      scanLock.current = false;
      setLoading(false);
    }
  }

  async function downloadReport() {
    if (!scan?._id || scan.status !== "COMPLETED" || downloading) {
      return;
    }

    setDownloading(true);
    setError("");

    try {
      const response = await api.get(`/reports/${scan._id}/pdf`, {
        responseType: "blob",
      });

      const blobUrl = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `CyberShield-Report-${scan._id}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch {
      setError("Unable to download the PDF report.");
    } finally {
      setDownloading(false);
    }
  }

  const findings = Array.isArray(scan?.findings)
    ? scan.findings
    : [];

  const severityCounts = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFO: 0,
  };

  findings.forEach((finding) => {
    if (Object.hasOwn(severityCounts, finding.severity)) {
      severityCounts[finding.severity]++;
    }
  });

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Page Header */}
      <div>
        <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
          ASSESSMENT ENGINE
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          Website Security Scanner
        </h1>

        <p className="mt-2 text-sm text-gray-400">
          Inspect website security headers and TLS certificate configuration.
        </p>
      </div>

      {/* Scanner Form */}
      <section className="panel p-6 md:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-[#f25c2a]/15 p-3 text-[#f25c2a]">
            <ScanSearch size={25} />
          </div>

          <div>
            <h2 className="font-semibold">
              Start New Assessment
            </h2>
            <p className="text-xs text-gray-500">
              Enter an authorized public website URL
            </p>
          </div>
        </div>

        <form onSubmit={handleScan}>
          <label className="mb-2 block text-sm text-gray-300">
            Target URL
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              className="field flex-1"
              type="text"
              inputMode="url"
              required
              disabled={loading}
              placeholder="https://example.com"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />

            <button
              type="submit"
              disabled={loading || !target.trim()}
              className="primary-button flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-40"
            >
              {loading ? (
                <RefreshCw size={17} className="animate-spin" />
              ) : (
                <ScanSearch size={17} />
              )}

              {loading ? "Scanning..." : "Start Scan"}
            </button>
          </div>

         <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4 text-sm text-gray-300">
  <input
    type="checkbox"
    checked={authorizationConfirmed}
    disabled={loading}
    onChange={(event) =>
      setAuthorizationConfirmed(event.target.checked)
    }
    className="mt-1 h-4 w-4 shrink-0 accent-yellow-500"
  />

  <span className="leading-6">
       I confirm that I own this website or have explicit permission
         to perform a security assessment on it.
        </span>
    </label> 
        </form>

      

        {/* Loading State */}
        {loading && (
          <div className="mt-6">
            <div className="mb-2 flex justify-between text-xs text-gray-400">
              <span>Running security assessment</span>
              <span>Please wait...</span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-[#343d49]">
              <div className="h-full w-2/3 animate-pulse rounded-full bg-[#f25c2a]" />
            </div>

            <p className="mt-3 text-xs text-gray-500">
              Checking website response, security headers and TLS configuration.
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
      </section>

      {/* Scan Results */}
      {scan && (
        <div className="space-y-5">
          {/* Risk Overview */}
          <section className="panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-green-400">
                  ASSESSMENT COMPLETED
                </p>

                <h2 className="mt-2 break-all text-xl font-semibold">
                  {scan.target}
                </h2>

                <p className="mt-2 text-xs text-gray-500">
                  HTTP {scan.httpStatus ?? "N/A"} ·{" "}
                  {scan.scanDuration ?? "N/A"} ms
                </p>
              </div>

              <div className="text-center">
                <p className="text-xs text-gray-500">
                  RISK SCORE
                </p>

                <p className="mt-1 text-4xl font-bold text-[#f25c2a]">
                  {scan.riskScore ?? 0}
                  <span className="text-lg text-gray-500">/100</span>
                </p>

                <p
                  className={`mt-1 text-sm font-semibold ${
                    riskColors[scan.riskLevel] || "text-gray-400"
                  }`}
                >
                  {scan.riskLevel || "UNKNOWN"}
                </p>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-[#141922] p-4">
                <Globe className="mb-2 text-[#f25c2a]" size={21} />
                <p className="text-xs text-gray-500">HTTPS</p>
                <p className="mt-1 font-semibold">
                  {scan.httpsAvailable ? "Available" : "Unavailable"}
                </p>
              </div>

              <div className="rounded-lg bg-[#141922] p-4">
                <LockKeyhole className="mb-2 text-green-400" size={21} />
                <p className="text-xs text-gray-500">TLS CERTIFICATE</p>
                <p className="mt-1 font-semibold">
                  {scan.tls?.certificatePresent ? "Detected" : "Not detected"}
                </p>
              </div>

              <div className="rounded-lg bg-[#141922] p-4">
                <AlertTriangle className="mb-2 text-yellow-400" size={21} />
                <p className="text-xs text-gray-500">TOTAL FINDINGS</p>
                <p className="mt-1 font-semibold">{findings.length}</p>
              </div>
            </div>

            {/* Severity Summary */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.entries(severityCounts).map(([severity, count]) => (
                <div key={severity} className="rounded-lg bg-[#141922] p-3">
                  <p className="text-xs text-gray-500">{severity}</p>
                  <p className={`mt-1 text-xl font-bold ${riskColors[severity] || "text-gray-300"}`}>
                    {count}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={downloadReport}
                disabled={downloading || scan.status !== "COMPLETED"}
                className="secondary-button flex items-center gap-2 disabled:opacity-50"
              >
                {downloading ? (
                  <RefreshCw size={17} className="animate-spin" />
                ) : (
                  <Download size={17} />
                )}
                {downloading ? "Preparing PDF..." : "Download PDF Report"}
              </button>

              <Link
                to={`/history/${scan._id}`}
                className="primary-button flex items-center gap-2"
              >
                <ExternalLink size={17} />
                View Full Report
              </Link>
            </div>
          </section>

          {/* TLS Details */}
          <section className="panel p-6">
            <h2 className="mb-5 font-semibold">
              TLS Certificate Analysis
            </h2>

            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <Detail
                label="Certificate Present"
                value={scan.tls?.certificatePresent ? "Yes" : "No"}
              />

              <Detail
                label="Certificate Trusted"
                value={scan.tls?.authorized ? "Yes" : "No"}
              />

              <Detail
                label="Hostname Valid"
                value={scan.tls?.hostnameValid ? "Yes" : "No"}
              />

              <Detail label="Protocol" value={scan.tls?.protocol} />
              <Detail label="Cipher" value={scan.tls?.cipher} />
              <Detail label="Issuer" value={scan.tls?.issuer} />
              <Detail label="Subject" value={scan.tls?.subject} />

              <Detail
                label="Expiry Date"
                value={
                  scan.tls?.validTo
                    ? new Date(scan.tls.validTo).toLocaleDateString()
                    : null
                }
              />

              <Detail
                label="Days Remaining"
                value={scan.tls?.daysRemaining}
              />
            </div>
          </section>

          {/* Findings */}
          <section className="panel p-6">
            <h2 className="mb-5 font-semibold">
              Security Findings
            </h2>

            {findings.length ? (
              <div className="space-y-4">
                {findings.map((finding, index) => (
                  <article
                    key={`${finding.title}-${index}`}
                    className="rounded-xl border border-[#343d49] bg-[#141922] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-semibold">
                        {index + 1}. {finding.title}
                      </h3>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                          severityColors[finding.severity] ||
                          "border-gray-500/30 text-gray-400"
                        }`}
                      >
                        {finding.severity}
                      </span>
                    </div>

                    <p className="mt-4 text-sm leading-6 text-gray-400">
                      {finding.description || "No description available."}
                    </p>

                    <div className="mt-4 rounded-lg bg-[#1c232d] p-3">
                      <p className="text-xs font-semibold text-gray-500">
                        EVIDENCE
                      </p>

                      <p className="mt-1 break-all text-sm text-gray-300">
                        {finding.evidence || "Not provided"}
                      </p>
                    </div>

                    <div className="mt-3">
                      <p className="text-xs font-semibold text-green-400">
                        RECOMMENDATION
                      </p>

                      <p className="mt-1 text-sm leading-6 text-gray-400">
                        {finding.recommendation ||
                          "Review this security configuration."}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-8 text-center">
                <ShieldCheck
                  className="mx-auto mb-3 text-green-400"
                  size={30}
                />

                <p className="font-semibold text-green-400">
                  No Security Findings
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  No issues were recorded by the checks performed.
                </p>
              </div>
            )}
          </section>

          {/* Website Information */}
          <section className="panel p-6">
            <h2 className="mb-5 font-semibold">
              Website Assessment Information
            </h2>

            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <Detail label="Target URL" value={scan.target} />
              <Detail label="Final URL" value={scan.finalUrl} />
              <Detail label="HTTP Status" value={scan.httpStatus} />
              <Detail label="Server" value={scan.server} />

              <Detail
                label="Scan Duration"
                value={
                  scan.scanDuration != null
                    ? `${scan.scanDuration} ms`
                    : null
                }
              />

              <Detail
                label="Assessment Date"
                value={
                  scan.createdAt
                    ? new Date(scan.createdAt).toLocaleString()
                    : null
                }
              />
            </div>
          </section>

          <div className="flex flex-wrap gap-3">
            <Link to="/history" className="secondary-button">
              View Scan History
            </Link>

            <button
              onClick={() => {
                setScan(null);
                setError("");
                setTarget("");
              }}
              className="secondary-button"
            >
              Start Another Assessment
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
