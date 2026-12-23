import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./context/AuthContext";
import AuditLogPage from "./pages/AuditLogPage";
import DashboardPage from "./pages/DashboardPage";
import FollowUpsPage from "./pages/FollowUpsPage";
import LoginPage from "./pages/LoginPage";
import PaymentsPage from "./pages/PaymentsPage";
import PortalDashboardPage from "./pages/PortalDashboardPage";
import PortalLoginPage from "./pages/PortalLoginPage";
import SchedulesPage from "./pages/SchedulesPage";
import StudentsPage from "./pages/StudentsPage";

function ProtectedLayout() {
  const { token } = useAuth();

  return token ? <Layout /> : <Navigate to="/login" replace />;
}

function OwnerOnly({ children }) {
  const { user } = useAuth();

  return user?.role === "owner" ? children : <Navigate to="/" replace />;
}

function ProtectedPortal() {
  return localStorage.getItem("portalToken")
    ? <PortalDashboardPage />
    : <Navigate to="/portal/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<LoginPage />} path="/login" />
      <Route element={<PortalLoginPage />} path="/portal/login" />
      <Route element={<ProtectedPortal />} path="/portal" />
      <Route element={<ProtectedLayout />}>
        <Route element={<DashboardPage />} path="/" />
        <Route element={<StudentsPage />} path="/students" />
        <Route element={<PaymentsPage />} path="/payments" />
        <Route element={<FollowUpsPage />} path="/follow-ups" />
        <Route element={<SchedulesPage />} path="/schedules" />
        <Route
          element={
            <OwnerOnly>
              <AuditLogPage />
            </OwnerOnly>
          }
          path="/audit-logs"
        />
      </Route>
      <Route element={<Navigate to="/" replace />} path="*" />
    </Routes>
  );
}
