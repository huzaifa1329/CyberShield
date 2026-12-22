
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  AlertTriangle,
  ShieldCheck,
  Download,
  Globe,
  LockKeyhole,
  Clock3,
  RefreshCw,
  Network,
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

function DetailField({ label, value }) {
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

export default function ScanDetails() {
  const { scanId } = useParams();

  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

 const loadScan = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const response = await api.get(`/scans/${scanId}`);
    setScan(response.data.data);
  } catch (err) {
    setScan(null);
    setError(
      err.response?.data?.message ||
        "Unable to retrieve this scan assessment."
    );
  } finally {
    setLoading(false);
  }
}, [scanId]);

useEffect(() => {
  let ignore = false;

  async function fetchScan() {
    try {
      const response = await api.get(`/scans/${scanId}`);

      if (!ignore) {
        setScan(response.data.data);
      }
    } catch (err) {
      if (!ignore) {
        setScan(null);
        setError(
          err.response?.data?.message ||
            "Unable to retrieve this scan assessment."
        );
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  }

  fetchScan();

  return () => {
    ignore = true;
  };
}, [scanId]);
  async function downloadReport() {
    if (!scan?._id || scan.status !== "COMPLETED") return;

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

  if (loading) {
    return (
      <div className="panel p-10 text-center text-gray-400">
        <RefreshCw className="mx-auto mb-3 animate-spin" size={24} />
        Loading assessment details...
      </div>
    );
  }

  if (error && !scan) {
    return (
      <div className="panel p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 text-red-400" size={30} />
        <h2 className="font-semibold">Assessment unavailable</h2>
        <p className="mt-2 text-sm text-red-300">{error}</p>
        <div className="mt-5 flex justify-center gap-3">
          <button onClick={loadScan} className="secondary-button">
            Retry
          </button>
          <Link to="/history" className="primary-button">
            Back to History
          </Link>
        </div>
      </div>
    );
  }

  const tls = scan?.tls || {};

  const network = scan?.network || {};
  const openPorts = Array.isArray(network.openPorts)
  ? network.openPorts
  : [];
  const scannedPorts = Array.isArray(network.scannedPorts)
  ? network.scannedPorts
  : [];

  const findings = Array.isArray(scan?.findings) ? scan.findings : [];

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
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/history"
            className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Scan History
          </Link>

          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            ASSESSMENT DETAILS
          </p>

          <h1 className="mt-2 text-3xl font-bold">Scan Report</h1>

          <p className="mt-2 break-all text-sm text-gray-400">
            {scan.target}
          </p>
        </div>

        {scan.status === "COMPLETED" && (
          <button
            onClick={downloadReport}
            disabled={downloading}
            className="primary-button flex items-center gap-2"
          >
            {downloading ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Download size={17} />
            )}
            {downloading ? "Preparing PDF..." : "Download PDF"}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs tracking-wider text-gray-500">
              SECURITY RISK SCORE
            </p>
            <p className="mt-2 text-5xl font-bold text-[#f25c2a]">
              {scan.riskScore ?? 0}
              <span className="text-xl text-gray-500">/100</span>
            </p>
            <p
              className={`mt-2 font-bold ${
                riskColors[scan.riskLevel] || "text-gray-400"
              }`}
            >
              {scan.riskLevel || "UNKNOWN"} RISK
            </p>
          </div>

          <div className="text-right">
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                scan.status === "COMPLETED"
                  ? "bg-green-500/10 text-green-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              {scan.status}
            </span>
            <p className="mt-4 text-xs text-gray-500">ASSESSMENT DATE</p>
            <p className="mt-1 text-sm text-gray-300">
              {new Date(scan.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-[#141922] p-4">
            <Globe className="mb-3 text-[#f25c2a]" size={21} />
            <p className="text-xs text-gray-500">HTTP STATUS</p>
            <p className="mt-1 text-lg font-semibold">
              {scan.httpStatus ?? "N/A"}
            </p>
          </div>

          <div className="rounded-lg bg-[#141922] p-4">
            <LockKeyhole className="mb-3 text-green-400" size={21} />
            <p className="text-xs text-gray-500">HTTPS</p>
            <p className="mt-1 text-lg font-semibold">
              {scan.httpsAvailable ? "Available" : "Unavailable"}
            </p>
          </div>

          <div className="rounded-lg bg-[#141922] p-4">
            <Clock3 className="mb-3 text-yellow-400" size={21} />
            <p className="text-xs text-gray-500">SCAN DURATION</p>
            <p className="mt-1 text-lg font-semibold">
              {scan.scanDuration != null
                ? `${scan.scanDuration} ms`
                : "N/A"}
            </p>
          </div>
        </div>
      </section>

      <section className="panel p-6">
        <div className="mb-5 flex items-center gap-3">
          <ShieldCheck className="text-[#f25c2a]" size={21} />
          <div>
            <h2 className="font-semibold">Website Security Information</h2>
            <p className="text-xs text-gray-500">
              HTTP response and server configuration
            </p>
          </div>
        </div>

        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <DetailField label="Target URL" value={scan.target} />
          <DetailField label="Final URL" value={scan.finalUrl} />
          <DetailField label="HTTP Status" value={scan.httpStatus} />
          <DetailField label="Server" value={scan.server} />
          <DetailField
            label="HTTPS Available"
            value={scan.httpsAvailable ? "Yes" : "No"}
          />
          <DetailField label="Scan Duration" value={`${scan.scanDuration ?? "N/A"} ms`} />
        </div>
      </section>

      <section className="panel p-6">
        <div className="mb-5 flex items-center gap-3">
          <LockKeyhole className="text-[#f25c2a]" size={21} />
          <div>
            <h2 className="font-semibold">TLS Certificate Analysis</h2>
            <p className="text-xs text-gray-500">
              Certificate trust, protocol and validity information
            </p>
          </div>
        </div>

        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <DetailField
            label="Certificate Present"
            value={tls.certificatePresent ? "Yes" : "No"}
          />
          <DetailField
            label="Certificate Trusted"
            value={tls.authorized ? "Yes" : "No"}
          />
          <DetailField
            label="Hostname Valid"
            value={tls.hostnameValid ? "Yes" : "No"}
          />
          <DetailField label="TLS Protocol" value={tls.protocol} />
          <DetailField label="Cipher" value={tls.cipher} />
          <DetailField label="Issuer" value={tls.issuer} />
          <DetailField label="Subject" value={tls.subject} />
          <DetailField
            label="Valid From"
            value={
              tls.validFrom
                ? new Date(tls.validFrom).toLocaleString()
                : null
            }
          />
          <DetailField
            label="Valid Until"
            value={
              tls.validTo
                ? new Date(tls.validTo).toLocaleString()
                : null
            }
          />
          <DetailField label="Days Remaining" value={tls.daysRemaining} />
          <DetailField
            label="Certificate Fingerprint"
            value={tls.fingerprint256}
          />
          <DetailField
            label="TLS Authorization Error"
            value={tls.authorizationError}
          />
        </div>
      </section>


  <section className="panel p-6">
    <div className="mb-5 flex items-center gap-3">
      <Network className="text-[#f25c2a]" size={21} />
      <div>
        <h2 className="font-semibold">Network Port Assessment</h2>
        <p className="text-xs text-gray-500">
          Limited TCP port discovery using Nmap
        </p>
      </div>
    </div>

    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
      <DetailField
        label="Network Scan Status"
        value={network.status}
      />
      <DetailField
        label="Scanned Host"
        value={network.scannedHost}
      />
      <DetailField
        label="Ports Checked"
        value={scannedPorts.length}
      />
      <DetailField
        label="Open Ports Found"
        value={network.openPortCount ?? openPorts.length}
      />
    </div>

    {network.status === "FAILED" && (
      <div className="mt-5 rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-4">
        <p className="text-sm font-semibold text-yellow-400">
          Network assessment unavailable
        </p>
        <p className="mt-2 break-all text-sm text-gray-400">
          {network.errorMessage || "Nmap assessment could not be completed."}
        </p>
      </div>
    )}

    {network.status === "COMPLETED" && (
      <div className="mt-6">
        <h3 className="mb-3 text-sm font-semibold text-gray-300">
          Open TCP Ports
        </h3>

        {openPorts.length > 0 ? (
          <div className="space-y-3">
            {openPorts.map((item) => (
              <div
                key={`${item.protocol}-${item.port}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#343d49] bg-[#141922] p-4"
              >
                <div>
                  <p className="font-semibold text-gray-200">
                    Port {item.port}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {item.service || "Unknown Service"} · {item.protocol || "TCP"}
                  </p>
                </div>

                <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-bold text-yellow-400">
                  {item.state || "OPEN"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-5 text-center">
            <ShieldCheck className="mx-auto mb-2 text-green-400" size={25} />
            <p className="font-semibold text-green-400">
              No Open Ports Detected
            </p>
            <p className="mt-1 text-xs text-gray-500">
              No open ports were detected among the predefined ports checked.
            </p>
          </div>
        )}
      </div>
    )}

    <p className="mt-5 text-xs leading-5 text-gray-500">
      An open port indicates an accessible network service; it does not
      independently confirm a vulnerability.
    </p>
  </section>


      <section className="panel p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Security Findings</h2>
            <p className="mt-1 text-xs text-gray-500">
              Issues detected during this assessment
            </p>
          </div>

          <span className="rounded-full bg-[#f25c2a]/10 px-3 py-1 text-xs font-semibold text-[#f25c2a]">
            {findings.length} Total Findings
          </span>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {Object.entries(severityCounts).map(([severity, count]) => (
            <div key={severity} className="rounded-lg bg-[#141922] p-3">
              <p className="text-xs text-gray-500">{severity}</p>
              <p
                className={`mt-1 text-xl font-bold ${
                  riskColors[severity] || "text-gray-300"
                }`}
              >
                {count}
              </p>
            </div>
          ))}
        </div>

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
              No issues were recorded by the checks performed in this assessment.
            </p>
          </div>
        )}
      </section>

      <div className="flex justify-start">
        <Link
          to="/history"
          className="secondary-button flex items-center gap-2"
        >
          <ArrowLeft size={16} />
          Back to Scan History
        </Link>
      </div>
    </div>
  );
}
