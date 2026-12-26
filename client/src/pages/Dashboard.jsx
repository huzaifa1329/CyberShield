
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Activity,
  ShieldCheck,
  AlertTriangle,
  ScanLine,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/client";

const COLORS = {
  CRITICAL: "#EF4444",
  HIGH: "#F25C2A",
  MEDIUM: "#EAB308",
  LOW: "#3B82F6",
  SECURE: "#22C55E",
};

function StatCard({ title, value, icon: Icon, color, description }) {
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

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/dashboard");
      setData(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api
      .get("/dashboard")
      .then((response) => setData(response.data.data))
      .catch((err) =>
        setError(err.response?.data?.message || "Unable to load dashboard.")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading && !data) {
    return <p className="py-20 text-center text-gray-400">Loading dashboard...</p>;
  }

  if (error && !data) {
    return (
      <div className="panel p-8 text-center">
        <p className="mb-4 text-red-400">{error}</p>
        <button onClick={loadDashboard} className="secondary-button">Retry</button>
      </div>
    );
  }

  const summary = data?.summary || {};
  const risks = (data?.riskDistribution || []).filter((item) => item.value > 0);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[2px] text-[#f25c2a]">
            OVERVIEW
          </p>
          <h1 className="mt-2 text-3xl font-bold">Security Dashboard</h1>
          <p className="mt-2 text-sm text-gray-400">
            Monitor your website security assessment activity.
          </p>
        </div>

        <div className="flex gap-2">
          <button onClick={loadDashboard} className="secondary-button flex items-center gap-2">
            <RefreshCw size={16} /> Refresh
          </button>
          <Link to="/scanner" className="primary-button flex items-center gap-2">
            <ScanLine size={17} /> New Scan
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Scans"
          value={summary.totalScans}
          icon={ScanLine}
          color="#F25C2A"
          description="All recorded assessments"
        />
        <StatCard
          title="Completed Scans"
          value={summary.completedScans}
          icon={ShieldCheck}
          color="#22C55E"
          description="Successfully completed"
        />
        <StatCard
          title="Average Risk Score"
          value={`${summary.averageRiskScore ?? 0}/100`}
          icon={Activity}
          color="#EAB308"
          description="Across recorded scans"
        />
        <StatCard
          title="Total Findings"
          value={summary.totalFindings}
          icon={AlertTriangle}
          color="#EF4444"
          description="Recorded security findings"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-5">
        <section className="panel p-5 xl:col-span-3">
          <div className="mb-6">
            <h2 className="font-semibold">Scan Activity</h2>
            <p className="mt-1 text-xs text-gray-500">Assessment activity over the last seven days</p>
          </div>

          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.activity || []}>
                <defs>
                  <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F25C2A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F25C2A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#303844" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" stroke="#8993A1" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} stroke="#8993A1" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#171C24", border: "1px solid #343d49", borderRadius: 9 }} />
                <Area type="monotone" dataKey="scans" stroke="#F25C2A" fill="url(#scanGradient)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel p-5 xl:col-span-2">
          <h2 className="font-semibold">Risk Distribution</h2>
          <p className="mt-1 text-xs text-gray-500">Scans grouped by risk level</p>

          <div className="h-[220px]">
            {risks.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={risks}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {risks.map((item) => (
                      <Cell key={item.name} fill={COLORS[item.name] || "#8993A1"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#171C24", border: "1px solid #343d49", borderRadius: 9 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-gray-500">
                No scan data available
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            {(data?.riskDistribution || []).map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-xs text-gray-400">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS[item.name] }} />
                {item.name} ({item.value})
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#2a323e] p-5">
          <div>
            <h2 className="font-semibold">Recent Scans</h2>
            <p className="mt-1 text-xs text-gray-500">Your latest saved assessments</p>
          </div>
          <Link to="/history" className="flex items-center gap-1 text-sm text-[#f25c2a]">
            View all <ArrowUpRight size={16} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#171c24] text-xs text-gray-500">
              <tr>
                <th className="p-4">TARGET</th>
                <th className="p-4">STATUS</th>
                <th className="p-4">RISK SCORE</th>
                <th className="p-4">RISK LEVEL</th>
                <th className="p-4">DATE</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentScans || []).map((scan) => (
                <tr key={scan._id} className="border-t border-[#2a323e]">
                  <td className="max-w-[240px] truncate p-4">{scan.target}</td>
                  <td className="p-4 text-green-400">{scan.status}</td>
                  <td className="p-4">{scan.riskScore}/100</td>
                  <td className="p-4">
                    <span style={{ color: COLORS[scan.riskLevel] || "#9CA3AF" }}>
                      {scan.riskLevel}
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
                    No scans have been recorded yet.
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
