import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Dashboard from "../dashboard/Dashboard";
import { Terminal, Lock, AlertCircle } from "lucide-react";
import { Navigate } from "react-router-dom";

export default function Admin() {
  const { user, isAdmin, login, loading } = useAuth();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const accentButton = "bg-[#8f1d24] hover:bg-[#a52830] text-white shadow-[0_16px_35px_rgba(143,29,36,0.28)]";

  // Parse active auth state
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorCode("Username credentials required.");
      return;
    }

    setLoggingIn(true);
    setErrorCode("");

    try {
      await login(email, password);
    } catch (err: any) {
      console.error("Firebase auth login failure:", err);
      if (err.code === "auth/operation-not-allowed") {
        setErrorCode("Email/Password sign-in is disabled. Enable it in Firebase Console under Authentication > Sign-in method.");
      } else if (err.code === "auth/user-not-found" || err.code === "auth/wrong-password" || err.code === "auth/invalid-credential") {
        setErrorCode("Invalid credential signature. Access authorization denied.");
      } else {
        setErrorCode(err.message || "An unexpected authenticator report arose.");
      }
    } finally {
      setLoggingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center">
        <span className="flex items-center space-x-2 text-xs font-mono text-slate-500 dark:text-slate-400">
          <span className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full" />
          <span>Syncing administrative credential records...</span>
        </span>
      </div>
    );
  }

  // If already authenticated, redirect to full workspace UI
  if (isAdmin) {
    return <Dashboard />;
  }
  if (user) return <Navigate to="/account" replace />;

  return (
    <div className="min-h-screen bg-[#17090b] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full rounded-2xl border border-[#4a171b] bg-[#241113]/95 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center space-x-2 text-slate-900 dark:text-white font-mono font-bold tracking-wider mb-4">
            <Terminal size={22} className="text-blue-600 dark:text-blue-400" />
            <span className="text-lg">ADMIN CORE TERMINAL</span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Admin Sign In
          </h2>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Secure portal for content and portfolio updates.
          </p>
        </div>

        {errorCode && (
          <div className="mb-6 p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start space-x-2 text-xs text-red-600 dark:text-red-400">
            <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
            <span>{errorCode}</span>
          </div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email-address" className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Email
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="appearance-none relative block w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 placeholder-slate-400 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900/50 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password-credentials" className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Password
              </label>
              <input
                id="password-credentials"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="appearance-none relative block w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 placeholder-slate-400 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/40 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className={`w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 border border-transparent text-sm font-mono font-medium rounded-xl transition-all cursor-pointer disabled:opacity-50 ${accentButton}`}
          >
            <Lock size={14} />
            <span>{loggingIn ? "Verifying Keys..." : "Access Administrative Link"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
