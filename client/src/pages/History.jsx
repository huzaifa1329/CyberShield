
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
  Filter,
  Eye,
} from "lucide-react";
import api from "../api/client";

const riskColors = {
  CRITICAL: "text-red-400",
  HIGH: "text-orange-400",
  MEDIUM: "text-yellow-400",
  LOW: "text-blue-400",
  SECURE: "text-green-400",
};

function StatusBadge({ status }) {
  const completed = status === "COMPLETED";

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
        completed
          ? "bg-green-500/10 text-green-400"
          : "bg-red-500/10 text-red-400"
      }`}
    >
      {status}
    </span>
  );
}

export default function History() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [downloadingId, setDownloadingId] = useState("");

const loadHistory = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const response = await api.get("/scans");
    setScans(response.data.data || []);
  } catch (err) {
    setError(
      err.response?.data?.message || "Unable to load scan history."
    );
  } finally {
    setLoading(false);
  }
}, []);

useEffect(() => {
  let ignore = false;

  async function fetchHistory() {
    try {
      const response = await api.get("/scans");

      if (!ignore) {
        setScans(response.data.data || []);
      }
    } catch (err) {
      if (!ignore) {
        setError(
          err.response?.data?.message || "Unable to load scan history."
        );
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  }

  fetchHistory();

  return () => {
    ignore = true;
  };
}, []);

  const filteredScans = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return scans.filter((scan) => {
      const matchesSearch =
        !normalizedSearch ||
        scan.target?.toLowerCase().includes(normalizedSearch);

      const matchesRisk =
        riskFilter === "ALL" || scan.riskLevel === riskFilter;

      const matchesStatus =
        statusFilter === "ALL" || scan.status === statusFilter;

      return matchesSearch && matchesRisk && matchesStatus;
    });
  }, [scans, search, riskFilter, statusFilter]);

  async function downloadReport(scanId) {
    setDownloadingId(scanId);
    setError("");

    try {
      const response = await api.get(`/reports/${scanId}/pdf`, {
        responseType: "blob",
      });

      const blobUrl = window.URL.createObjectURL(
        new Blob([response.data], { type: "application/pdf" })
      );

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `CyberShield-Report-${scanId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch {
      setError("Unable to download the selected PDF report.");
    } finally {
      setDownloadingId("");
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            ASSESSMENT RECORDS
          </p>
          <h1 className="mt-2 text-3xl font-bold">Scan History</h1>
          <p className="mt-2 text-sm text-gray-400">
            Search, filter and review your previous security assessments.
          </p>
        </div>

        <button
          onClick={loadHistory}
          disabled={loading}
          className="secondary-button flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-4">
          <p className="text-xs text-gray-500">TOTAL ASSESSMENTS</p>
          <p className="mt-2 text-2xl font-bold">{scans.length}</p>
        </div>

        <div className="panel p-4">
          <p className="text-xs text-gray-500">COMPLETED</p>
          <p className="mt-2 text-2xl font-bold text-green-400">
            {scans.filter((scan) => scan.status === "COMPLETED").length}
          </p>
        </div>

        <div className="panel p-4">
          <p className="text-xs text-gray-500">HIGH / CRITICAL RISK</p>
          <p className="mt-2 text-2xl font-bold text-red-400">
            {
              scans.filter(
                (scan) =>
                  scan.riskLevel === "HIGH" ||
                  scan.riskLevel === "CRITICAL"
              ).length
            }
          </p>
        </div>
      </div>

      <section className="panel p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={17} className="text-[#f25c2a]" />
          <h2 className="font-semibold">Find Assessments</h2>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="search"
              className="field w-full pl-10"
              placeholder="Search website URL..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            className="field w-full"
            value={riskFilter}
            onChange={(event) => setRiskFilter(event.target.value)}
          >
            <option value="ALL">All Risk Levels</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
            <option value="SECURE">Secure</option>
          </select>

          <select
            className="field w-full"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-gray-500">
            Showing {filteredScans.length} of {scans.length} assessments
          </p>

          <button
            onClick={() => {
              setSearch("");
              setRiskFilter("ALL");
              setStatusFilter("ALL");
            }}
            className="text-xs text-[#f25c2a] hover:text-orange-300"
          >
            Clear filters
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a323e] p-5">
          <div>
            <h2 className="font-semibold">Assessment Records</h2>
            <p className="mt-1 text-xs text-gray-500">
              Your latest saved security scans
            </p>
          </div>
          <ShieldCheck size={21} className="text-[#f25c2a]" />
        </div>

        {loading ? (
          <p className="p-10 text-center text-gray-400">
            Loading scan history...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-[#171c24] text-xs text-gray-500">
                <tr>
                  <th className="p-4">TARGET</th>
                  <th className="p-4">DATE</th>
                  <th className="p-4">STATUS</th>
                  <th className="p-4">SCORE</th>
                  <th className="p-4">RISK LEVEL</th>
                  <th className="p-4">ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredScans.map((scan) => (
                  <tr
                    key={scan._id}
                    className="border-t border-[#2a323e] transition hover:bg-white/[0.02]"
                  >
                    <td className="max-w-[260px] truncate p-4 font-medium">
                      {scan.target}
                    </td>

                    <td className="whitespace-nowrap p-4 text-gray-400">
                      {new Date(scan.createdAt).toLocaleString()}
                    </td>

                    <td className="p-4">
                      <StatusBadge status={scan.status} />
                    </td>

                    <td className="p-4 font-semibold">
                      {scan.riskScore ?? 0}/100
                    </td>

                    <td
                      className={`p-4 font-semibold ${
                        riskColors[scan.riskLevel] || "text-gray-400"
                      }`}
                    >
                      {scan.riskLevel || "UNKNOWN"}
                    </td>

                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <Link
                          to={`/history/${scan._id}`}
                          title="View scan details"
                          aria-label="View scan details"
                          className="text-gray-400 hover:text-white"
                        >
                          <Eye size={18} />
                        </Link>

                        {scan.status === "COMPLETED" && (
                          <button
                            onClick={() => downloadReport(scan._id)}
                            disabled={downloadingId === scan._id}
                            title="Download PDF report"
                            aria-label="Download PDF report"
                            className="text-[#f25c2a] hover:text-orange-300 disabled:opacity-50"
                          >
                            {downloadingId === scan._id ? (
                              <RefreshCw size={17} className="animate-spin" />
                            ) : (
                              <Download size={17} />
                            )}
                          </button>
                        )}

                        <Link
                          to="/scanner"
                          title="Start a new scan"
                          aria-label="Open scanner"
                          className="text-gray-400 hover:text-white"
                        >
                          <ExternalLink size={17} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}

                {!filteredScans.length && (
                  <tr>
                    <td
                      colSpan="6"
                      className="p-10 text-center text-gray-500"
                    >
                      {scans.length
                        ? "No assessments match your search or filters."
                        : "No saved scans yet. Start your first assessment."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
