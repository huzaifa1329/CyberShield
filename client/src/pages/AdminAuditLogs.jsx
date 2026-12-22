
import { useEffect, useState } from "react";
import { ClipboardList, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import api from "../api/client";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchLogs() {
      try {
        const response = await api.get("/admin/audit-logs", {
          params: {
            page,
            limit: 10,
            action: action || undefined,
          },
        });

        if (!ignore) {
          setLogs(response.data.data.logs || []);
          setTotalPages(response.data.data.pagination.totalPages || 0);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load audit logs."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    fetchLogs();

    return () => {
      ignore = true;
    };
  }, [page, action]);

  async function refreshLogs() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/audit-logs", {
        params: {
          page,
          limit: 10,
          action: action || undefined,
        },
      });

      setLogs(response.data.data.logs || []);
      setTotalPages(response.data.data.pagination.totalPages || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to refresh audit logs.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            ADMINISTRATION
          </p>
          <h1 className="mt-2 text-3xl font-bold">Audit Logs</h1>
          <p className="mt-2 text-sm text-gray-400">
            Review recorded administrator account-management actions.
          </p>
        </div>

        <button
          onClick={refreshLogs}
          disabled={loading}
          className="secondary-button flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <section className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ClipboardList className="text-[#f25c2a]" size={22} />
            <div>
              <h2 className="font-semibold">Administrator Activity</h2>
              <p className="text-xs text-gray-500">
                Account status changes and their recorded reasons.
              </p>
            </div>
          </div>

          <select
            className="field max-w-xs"
            value={action}
            onChange={(event) => {
              setPage(1);
              setAction(event.target.value);
            }}
          >
            <option value="">All actions</option>
            <option value="ACCOUNT_DISABLED">Account disabled</option>
            <option value="ACCOUNT_ACTIVATED">Account activated</option>
          </select>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <section className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#171c24] text-xs text-gray-500">
              <tr>
                <th className="p-4">ACTION</th>
                <th className="p-4">ADMINISTRATOR</th>
                <th className="p-4">TARGET USER</th>
                <th className="p-4">REASON</th>
                <th className="p-4">DATE</th>
              </tr>
            </thead>

            <tbody>
              {logs.map((log) => (
                <tr key={log._id} className="border-t border-[#2a323e]">
                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        log.action === "ACCOUNT_DISABLED"
                          ? "bg-red-500/10 text-red-400"
                          : "bg-green-500/10 text-green-400"
                      }`}
                    >
                      {log.action === "ACCOUNT_DISABLED"
                        ? "DISABLED"
                        : "ACTIVATED"}
                    </span>
                  </td>

                  <td className="p-4">
                    <p>{log.actorId?.fullName || "Unavailable"}</p>
                    <p className="text-xs text-gray-500">
                      {log.actorId?.email || ""}
                    </p>
                  </td>

                  <td className="p-4">
                    <p>{log.targetUserId?.fullName || "Unavailable"}</p>
                    <p className="text-xs text-gray-500">
                      {log.targetUserId?.email || ""}
                    </p>
                  </td>

                  <td className="max-w-sm whitespace-normal p-4 text-gray-300">
                    {log.reason}
                  </td>

                  <td className="whitespace-nowrap p-4 text-xs text-gray-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}

              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-10 text-center text-gray-500">
                    No audit records found.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan="5" className="p-10 text-center text-gray-400">
                    Loading audit records...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#2a323e] p-4">
          <p className="text-xs text-gray-500">
            Page {page} of {Math.max(1, totalPages)}
          </p>

          <div className="flex gap-2">
            <button
              className="secondary-button flex items-center gap-1"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft size={16} /> Previous
            </button>

            <button
              className="secondary-button flex items-center gap-1"
              disabled={loading || totalPages === 0 || page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
