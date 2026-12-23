import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { getAnalyticsSummary } from "../api/feeflow";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { label: "Dashboard", to: "/" },
  { label: "Students", to: "/students" },
  { label: "Payments", to: "/payments" },
  { label: "Follow-ups", to: "/follow-ups" },
  { label: "Schedules", to: "/schedules" },
  { label: "Audit Trail", to: "/audit-logs", ownerOnly: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const instituteQuery = useQuery({
    queryKey: ["analyticsSummary"],
    queryFn: getAnalyticsSummary,
    enabled: user?.role === "owner" || user?.role === "staff",
  });
  const instituteName = instituteQuery.data?.data?.data?.instituteName || "FeeFlow";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const sidebar = (
    <aside className={`flex h-full flex-col bg-white ${sidebarCollapsed ? "w-20" : "w-64"} border-r border-slate-200 px-4 py-5 transition-[width]`}>
      <div className={`mb-7 flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
        {!sidebarCollapsed && (
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">{instituteName}</p>
            <p className="text-xs text-slate-500">Institute workspace</p>
          </div>
        )}
        <button
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden rounded-md border border-slate-200 px-2 py-1 text-slate-600 hover:bg-slate-50 md:inline-flex"
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          type="button"
        >
          {sidebarCollapsed ? "»" : "«"}
        </button>
      </div>
      {sidebarCollapsed && (
        <p aria-label="FeeFlow" className="mb-7 text-center text-lg font-bold text-teal-700">F</p>
      )}
      <nav aria-label="Main navigation" className="flex flex-col gap-1">
        {navigation
          .filter(({ ownerOnly }) => !ownerOnly || user?.role === "owner")
          .map(({ label, to }) => (
            <NavLink
              aria-label={sidebarCollapsed ? label : undefined}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-teal-50 text-teal-900 ring-1 ring-inset ring-teal-200"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                } ${sidebarCollapsed ? "text-center" : ""}`
              }
              end={to === "/"}
              key={to}
              onClick={() => setMobileOpen(false)}
              title={sidebarCollapsed ? label : undefined}
              to={to}
            >
              {sidebarCollapsed ? label.slice(0, 1) : label}
            </NavLink>
          ))}
      </nav>
    </aside>
  );

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <div className={`hidden shrink-0 md:block ${sidebarCollapsed ? "w-20" : "w-64"}`}>
        {sidebar}
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
            type="button"
          />
          <div className="relative h-full w-[min(18rem,85vw)] shadow-xl">
            {sidebar}
          </div>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-expanded={mobileOpen}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 md:hidden"
              onClick={() => setMobileOpen(true)}
              type="button"
            >
              Menu
            </button>
            <div className="min-w-0 text-sm text-slate-500">
              <span className="hidden sm:inline">Signed in as </span>
              <span className="truncate font-semibold text-slate-900">
                {user?.name || user?.email}
              </span>
              {user?.role && (
                <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {user.role === "owner" ? "Owner" : "Staff"}
                </span>
              )}
            </div>
          </div>
          <button
            className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            onClick={handleLogout}
            type="button"
          >
            Log out
          </button>
        </header>

        <main className="min-w-0 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
