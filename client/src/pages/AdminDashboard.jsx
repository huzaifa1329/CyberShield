import { useEffect, useState } from "react";
import {
  Activity,
  Users,
  ScanLine,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import api from "../api/client";

const RISK_COLORS = {
  CRITICAL: "#EF4444",
  HIGH: "#F25C2A",
  MEDIUM: "#EAB308",
  LOW: "#3B82F6",
  SECURE: "#22C55E",
};

function StatCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-400">{title}</p>
        <div className="rounded-lg p-2" style={{ background: `${color}20` }}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
      <p className="mt-5 text-3xl font-bold">{value ?? 0}</p>
      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [suspiciousUsers, setSuspiciousUsers] = useState([]);
  const [suspiciousLoading, setSuspiciousLoading] = useState(true);
  const [suspiciousError, setSuspiciousError] = useState("");

  async function handleRefresh() {
  setLoading(true);
  setError("");

  try {
    const response = await api.get("/admin/overview");
    setData(response.data.data);
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Unable to load administrator overview."
    );
  } finally {
    setLoading(false);
  }
}

  useEffect(() => {
  let ignore = false;

  async function fetchOverview() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/overview");

      if (!ignore) {
        setData(response.data.data);
      }
    } catch (err) {
      if (!ignore) {
        setError(
          err.response?.data?.message ||
          "Unable to load administrator overview."
        );
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  }

  fetchOverview();

  async function fetchSuspiciousUsers() {
    try {
      const response = await api.get("/admin/suspicious-users", {
        params: { windowMinutes: 60 },
      });
      if (!ignore) {
        setSuspiciousUsers(response.data.data.suspiciousUsers || []);
        setSuspiciousError("");
      }
    } catch (err) {
      if (!ignore) {
        setSuspiciousError(
          err.response?.data?.message ||
          "Unable to load suspicious activity review."
        );
      }
    } finally {
      if (!ignore) setSuspiciousLoading(false);
    }
  }

  fetchSuspiciousUsers();

  return () => {
    ignore = true;
  };
}, []);

  if (loading && !data) {
    return <p className="py-20 text-center text-gray-400">Loading admin dashboard...</p>;
  }

  if (error && !data) {
    return (
      <div className="panel p-8 text-center">
        <p className="mb-4 text-red-400">{error}</p>
        <button onClick={handleRefresh} className="secondary-button">
          Retry
        </button>
      </div>
    );
  }

  const users = data?.users || {};
  const scans = data?.scans || {};
  const risks = Object.entries(data?.riskDistribution || {})
    .map(([name, value]) => ({ name, value }))
    .filter((item) => item.value > 0);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            ADMINISTRATION
          </p>
          <h1 className="mt-2 text-3xl font-bold">Admin Dashboard</h1>
          <p className="mt-2 text-sm text-gray-400">
            Monitor users, security assessments and platform activity.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={loading}
          className="secondary-button flex items-center gap-2"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Users"
          value={users.total}
          description={`${users.active ?? 0} active accounts`}
          icon={Users}
          color="#3B82F6"
        />
        <StatCard
          title="Total Scans"
          value={scans.total}
          description="All platform assessments"
          icon={ScanLine}
          color="#F25C2A"
        />
        <StatCard
          title="Completed Scans"
          value={scans.completed}
          description={`${scans.failed ?? 0} failed assessments`}
          icon={ShieldCheck}
          color="#22C55E"
        />
        <StatCard
          title="Disabled Accounts"
          value={users.disabled}
          description="Accounts currently disabled"
          icon={AlertTriangle}
          color="#EAB308"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        <section className="panel p-5 xl:col-span-2">
          <h2 className="font-semibold">Platform Risk Distribution</h2>
          <p className="mt-1 text-xs text-gray-500">
            Completed scans grouped by risk level
          </p>

          <div className="h-65">
            {risks.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={risks}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                  >
                    {risks.map((item) => (
                      <Cell
                        key={item.name}
                        fill={RISK_COLORS[item.name] || "#8993A1"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "#171C24",
                      border: "1px solid #343d49",
                      borderRadius: 9,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-gray-500">
                No completed scans available
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {Object.entries(data?.riskDistribution || {}).map(([name, value]) => (
              <div key={name} className="flex items-center gap-2 text-xs text-gray-400">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: RISK_COLORS[name] }}
                />
                {name} ({value})
              </div>
            ))}
          </div>
        </section>

        <section className="panel p-5 xl:col-span-3">
          <h2 className="font-semibold">Platform Statistics</h2>
          <p className="mt-1 text-xs text-gray-500">
            Current system assessment summary
          </p>

          <div className="mt-6 space-y-6">
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-gray-400">Active users</span>
                <span>{users.active ?? 0} / {users.total ?? 0}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#303844]">
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{
                    width: `${users.total ? (users.active / users.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-gray-400">Completed scans</span>
                <span>{scans.completed ?? 0} / {scans.total ?? 0}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#303844]">
                <div
                  className="h-full rounded-full bg-green-500"
                  style={{
                    width: `${scans.total ? (scans.completed / scans.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#141922] p-4">
                <p className="text-xs text-gray-500">Failed scans</p>
                <p className="mt-2 text-2xl font-bold text-red-400">
                  {scans.failed ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#141922] p-4">
                <p className="text-xs text-gray-500">Disabled users</p>
                <p className="mt-2 text-2xl font-bold text-yellow-400">
                  {users.disabled ?? 0}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#343d49] p-4">
              <div className="flex items-center gap-3">
                <Activity className="text-[#f25c2a]" />
                <div>
                  <p className="text-sm font-semibold">Platform monitoring</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Overview reflects the latest saved database records.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>


      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a323e] p-5">
          <div className="flex items-center gap-3">
            <ShieldAlert className="text-[#f25c2a]" size={22} />
            <div>
              <h2 className="font-semibold">Suspicious Activity Review</h2>
              <p className="mt-1 text-xs text-gray-500">
                Accounts with repeated recorded security events in the last 60 minutes.
                Flags are review signals, not proof of abuse.
              </p>
            </div>
          </div>
          <a href="/admin/users" className="secondary-button text-sm">
            Open User Management
          </a>
        </div>

        {suspiciousError && (
          <div className="m-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {suspiciousError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#171c24] text-xs text-gray-500">
              <tr>
                <th className="p-4">USER</th>
                <th className="p-4">ACCOUNT</th>
                <th className="p-4">EVENTS</th>
                <th className="p-4">EVENT TYPES</th>
                <th className="p-4">LAST ACTIVITY</th>
                <th className="p-4">LAST IP</th>
              </tr>
            </thead>
            <tbody>
              {suspiciousUsers.map((item) => (
                <tr key={item.user._id} className="border-t border-[#2a323e]">
                  <td className="p-4">
                    <p>{item.user.fullName}</p>
                    <p className="text-xs text-gray-500">{item.user.email}</p>
                  </td>
                  <td className="p-4">
                    <span className={item.user.isActive ? "text-green-400" : "text-red-400"}>
                      {item.user.isActive ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="rounded-full bg-orange-500/10 px-3 py-1 text-orange-300">
                      {item.eventCount}
                    </span>
                    {item.highSeverityCount > 0 && (
                      <p className="mt-1 text-xs text-red-400">
                        {item.highSeverityCount} high severity
                      </p>
                    )}
                  </td>
                  <td className="max-w-xs p-4 text-xs text-gray-400">
                    {(item.eventTypes || []).join(", ")}
                  </td>
                  <td className="whitespace-nowrap p-4 text-xs text-gray-400">
                    {item.lastActivity ? new Date(item.lastActivity).toLocaleString() : "—"}
                  </td>
                  <td className="whitespace-nowrap p-4 text-xs text-gray-500">
                    {item.lastIp || "Unavailable"}
                  </td>
                </tr>
              ))}
              {!suspiciousLoading && suspiciousUsers.length === 0 && !suspiciousError && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    No users currently meet the review thresholds.
                  </td>
                </tr>
              )}
              {suspiciousLoading && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-400">
                    Checking recent security events...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-[#2a323e] p-5">
          <h2 className="font-semibold">Recent Platform Scans</h2>
          <p className="mt-1 text-xs text-gray-500">
            Latest five assessments across all accounts
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#171c24] text-xs text-gray-500">
              <tr>
                <th className="p-4">TARGET</th>
                <th className="p-4">USER</th>
                <th className="p-4">STATUS</th>
                <th className="p-4">RISK</th>
                <th className="p-4">DATE</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentScans || []).map((scan) => (
                <tr key={scan._id} className="border-t border-[#2a323e]">
                  <td className="max-w-55 truncate p-4">{scan.target}</td>
                  <td className="p-4">
                    <p>{scan.userId?.fullName || "Unknown user"}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {scan.userId?.email || "Unavailable"}
                    </p>
                  </td>
                  <td className="p-4">
                    <span className={scan.status === "COMPLETED" ? "text-green-400" : "text-red-400"}>
                      {scan.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <span style={{ color: RISK_COLORS[scan.riskLevel] || "#9CA3AF" }}>
                      {scan.riskLevel || "N/A"}
                    </span>
                    <span className="ml-2 text-gray-500">
                      {scan.riskScore ?? 0}/100
                    </span>
                  </td>
                  <td className="whitespace-nowrap p-4 text-gray-400">
                    {new Date(scan.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}

              {!data?.recentScans?.length && (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-gray-500">
                    No platform scans recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}