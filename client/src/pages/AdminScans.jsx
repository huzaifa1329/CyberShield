import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  FileSearch,
} from "lucide-react";
import api from "../api/client";

const RISK_COLORS = {
  CRITICAL: "#EF4444",
  HIGH: "#F25C2A",
  MEDIUM: "#EAB308",
  LOW: "#3B82F6",
  SECURE: "#22C55E",
};

export default function AdminScans() {
  const [scans, setScans] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [riskLevel, setRiskLevel] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

 async function refreshScans() {
  setLoading(true);
  setError("");

  try {
    const response = await api.get("/admin/scans", {
      params: {
        page: pagination.page,
        limit: pagination.limit,
        search: search || undefined,
        status: status || undefined,
        riskLevel: riskLevel || undefined,
      },
    });

    setScans(response.data.data.scans || []);
    setPagination(response.data.data.pagination);
  } catch (err) {
    setError(err.response?.data?.message || "Unable to load platform scans.");
  } finally {
    setLoading(false);
  }
}

  useEffect(() => {
  let ignore = false;

  async function fetchScans() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/scans", {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          search: search || undefined,
          status: status || undefined,
          riskLevel: riskLevel || undefined,
        },
      });

      if (!ignore) {
        setScans(response.data.data.scans || []);
        setPagination(response.data.data.pagination);
      }
    } catch (err) {
      if (!ignore) {
        setError(
          err.response?.data?.message ||
          "Unable to load platform scans."
        );
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  }

  fetchScans();

  return () => {
    ignore = true;
  };
}, [pagination.page, pagination.limit, search, status, riskLevel]);

  function handleSearch(event) {
    event.preventDefault();
    setPagination((previous) => ({ ...previous, page: 1 }));
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            ADMINISTRATION
          </p>
          <h1 className="mt-2 text-3xl font-bold">All Platform Scans</h1>
          <p className="mt-2 text-sm text-gray-400">
            Review security assessments submitted by all registered users.
          </p>
        </div>

        <button
          onClick={refreshScans}
          disabled={loading}
          className="secondary-button flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <FileSearch size={21} className="text-[#f25c2a]" />
          <p className="mt-4 text-sm text-gray-400">Total matching scans</p>
          <p className="mt-1 text-2xl font-bold">{pagination.total}</p>
        </div>

        <div className="panel p-5">
          <div className="h-3 w-3 rounded-full bg-green-400" />
          <p className="mt-4 text-sm text-gray-400">Completed on current page</p>
          <p className="mt-1 text-2xl font-bold">
            {scans.filter((scan) => scan.status === "COMPLETED").length}
          </p>
        </div>

        <div className="panel p-5">
          <div className="h-3 w-3 rounded-full bg-red-400" />
          <p className="mt-4 text-sm text-gray-400">Failed on current page</p>
          <p className="mt-1 text-2xl font-bold">
            {scans.filter((scan) => scan.status === "FAILED").length}
          </p>
        </div>
      </div>

      <section className="panel p-5">
        <form
          onSubmit={handleSearch}
          className="grid gap-3 md:grid-cols-[1fr_180px_180px_auto]"
        >
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              className="field pl-10"
              placeholder="Search target URL..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>

          <select
            className="field"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPagination((previous) => ({ ...previous, page: 1 }));
            }}
          >
            <option value="">All statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>

          <select
            className="field"
            value={riskLevel}
            onChange={(event) => {
              setRiskLevel(event.target.value);
              setPagination((previous) => ({ ...previous, page: 1 }));
            }}
          >
            <option value="">All risk levels</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
            <option value="SECURE">Secure</option>
          </select>

          <button type="submit" className="primary-button">
            Search
          </button>
        </form>
      </section>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <section className="panel overflow-hidden">
        <div className="border-b border-[#2a323e] p-5">
          <h2 className="font-semibold">Platform Assessment Records</h2>
          <p className="mt-1 text-xs text-gray-500">
            {pagination.total} matching record(s)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#171c24] text-xs text-gray-500">
              <tr>
                <th className="p-4">TARGET</th>
                <th className="p-4">SUBMITTED BY</th>
                <th className="p-4">STATUS</th>
                <th className="p-4">RISK SCORE</th>
                <th className="p-4">RISK LEVEL</th>
                <th className="p-4">DATE</th>
              </tr>
            </thead>

            <tbody>
              {scans.map((scan) => (
                <tr key={scan._id} className="border-t border-[#2a323e]">
                  <td className="max-w-55 truncate p-4" title={scan.target}>
                    {scan.target}
                  </td>

                  <td className="p-4">
                    <p>{scan.userId?.fullName || "Unknown user"}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {scan.userId?.email || "Unavailable"}
                    </p>
                  </td>

                  <td className="p-4">
                    <span
                      className={
                        scan.status === "COMPLETED"
                          ? "text-green-400"
                          : "text-red-400"
                      }
                    >
                      {scan.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap p-4 font-semibold">
                    {scan.riskScore ?? 0}/100
                  </td>

                  <td className="p-4">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-semibold"
                      style={{
                        color: RISK_COLORS[scan.riskLevel] || "#9CA3AF",
                        background: `${RISK_COLORS[scan.riskLevel] || "#9CA3AF"}18`,
                      }}
                    >
                      {scan.riskLevel || "N/A"}
                    </span>
                  </td>

                  <td className="whitespace-nowrap p-4 text-gray-400">
                    {new Date(scan.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}

              {!loading && scans.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-gray-500">
                    No scan records found.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-gray-400">
                    Loading platform scans...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2a323e] p-4">
          <p className="text-xs text-gray-500">
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
          </p>

          <div className="flex gap-2">
            <button
              className="secondary-button flex items-center gap-1"
              disabled={pagination.page <= 1 || loading}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page - 1,
                }))
              }
            >
              <ChevronLeft size={16} /> Previous
            </button>

            <button
              className="secondary-button flex items-center gap-1"
              disabled={
                loading ||
                pagination.page >= pagination.totalPages ||
                pagination.totalPages === 0
              }
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  page: previous.page + 1,
                }))
              }
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}