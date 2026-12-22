import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { label: "Dashboard", to: "/" },
  { label: "Students", to: "/students" },
  { label: "Follow-ups", to: "/follow-ups" },
  { label: "Schedules", to: "/schedules" },
  { label: "Audit Trail", to: "/audit-logs", ownerOnly: true },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <aside className="bg-slate-900 px-5 py-6 text-white md:flex md:w-64 md:flex-col">
        <div className="mb-7 text-xl font-bold tracking-tight">FeeFlow</div>
        <nav aria-label="Main navigation" className="flex gap-2 md:flex-col">
          {navigation
            .filter(({ ownerOnly }) => !ownerOnly || user?.role === "owner")
            .map(({ label, to }) => (
            <NavLink
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
              end={to === "/"}
              key={to}
              to={to}
            >
              {label}
            </NavLink>
            ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white px-5 py-3 sm:px-8">
          <div className="text-sm text-slate-500">
            Signed in as{" "}
            <span className="font-semibold text-slate-800">
              {user?.name || user?.email}
            </span>
            {user?.role && (
              <span className="ml-2 rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-600">
                {user.role.replace("_", " ")}
              </span>
            )}
          </div>
          <button
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            onClick={handleLogout}
            type="button"
          >
            Log out
          </button>
        </header>

        <main className="p-5 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
