import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  ScanSearch,
  History,
  LogOut,
  Menu,
  X,
  FileText,
  Users,
  ClipboardList,
  Network,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../../context/useAuth";

const userNavigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "New Scan", path: "/scanner", icon: ScanSearch },
  { label: "Digital Footprint", path: "/osint", icon: Network },
  { label: "Scan History", path: "/history", icon: History },
];

const adminNavigation = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard },
  { label: "User Management", path: "/admin/users", icon: Users },
  { label: "Scan Monitoring", path: "/admin/scans", icon: FileText },
  { label: "Audit Logs", path: "/admin/audit-logs", icon: ClipboardList },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === "admin";
const navigation = isAdmin ? adminNavigation : userNavigation;
  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const NavItem = ({ item }) => {
    const Icon = item.icon;

    return (
      <NavLink
        to={item.path}
        end={item.path === "/admin"}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
            isActive
              ? "bg-[#f25c2a] text-white"
              : "text-gray-400 hover:bg-[#252e3a] hover:text-white"
          }`
        }
      >
        <Icon size={19} />
        {item.label}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-[#2a323e] p-6">
        <div className="rounded-xl bg-[#f25c2a] p-2">
          <ShieldCheck size={25} />
        </div>

        <div>
          <h1 className="font-bold tracking-wide">CyberShield</h1>
          <p className="text-[10px] tracking-[2px] text-gray-500">
            SECURITY CENTER
          </p>
        </div>
      </div>

  <div className="px-5 pt-8 text-[10px] font-bold tracking-[2px] text-gray-500">
  {isAdmin ? "ADMINISTRATION" : "WORKSPACE"}
</div>

<nav className="flex-1 space-y-2 p-4">
  {navigation.map((item) => (
    <NavItem key={item.path} item={item} />
  ))}
</nav>

      <div className="border-t border-[#2a323e] p-4">
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#141922] p-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#343d49] font-bold">
            {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user?.fullName || "User"}
            </p>
            <p className="truncate text-xs text-gray-500">
              {user?.email}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#f25c2a]">
              {user?.role || "user"}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-[#252e3a] hover:text-white"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#101318]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#2a323e] bg-[#171c24] lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />

          <aside className="relative h-full w-72 bg-[#171c24]">
            <button
              className="absolute right-3 top-5 z-10 text-gray-400"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X />
            </button>

            {sidebarContent}
          </aside>
        </div>
      )}

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-20 flex h-17.5 items-center justify-between border-b border-[#2a323e] bg-[#101318]/95 px-5 backdrop-blur md:px-8">
          <button
            className="text-gray-300 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>

          <div className="hidden items-center gap-2 text-sm text-gray-400 sm:flex">
            <ShieldCheck size={17} className="text-[#f25c2a]" />
            {isAdmin ? "Administration Center" : "Security Assessment Platform"}
          </div>

          <div className="flex items-center gap-2 text-xs text-green-400">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            API Connected
          </div>
        </header>

        <div className="p-5 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}