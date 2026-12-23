import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { portalLogin } from "../api/portal";

export default function PortalLoginPage() {
  const navigate = useNavigate();
  const [studentCode, setStudentCode] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (localStorage.getItem("portalToken")) {
    return <Navigate to="/portal" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const response = await portalLogin(studentCode.trim(), phone.trim());
      localStorage.setItem("portalToken", response.data.data.token);
      navigate("/portal", { replace: true });
    } catch (loginError) {
      setError(
        loginError.response?.data?.error?.message ||
          "Unable to sign in. Check your Student ID and phone number.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/70 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-700">
          FeeFlow
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          Student / Parent Portal
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Sign in to view fee details, receipts, and class schedules.
        </p>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-700"
              htmlFor="portal-student-code"
            >
              Student ID
            </label>
            <input
              autoComplete="username"
              className="tabular-nums w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              id="portal-student-code"
              onChange={(event) => setStudentCode(event.target.value)}
              required
              value={studentCode}
            />
          </div>
          <div>
            <label
              className="mb-2 block text-sm font-medium text-slate-700"
              htmlFor="portal-phone"
            >
              Phone number
            </label>
            <input
              autoComplete="tel"
              className="tabular-nums w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
              id="portal-phone"
              onChange={(event) => setPhone(event.target.value)}
              required
              type="tel"
              value={phone}
            />
          </div>
          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
          <button
            className="w-full rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        <Link
          className="mt-6 block text-center text-sm font-semibold text-teal-800 hover:text-teal-900"
          to="/login"
        >
          Institute staff sign in
        </Link>
      </section>
    </main>
  );
}
