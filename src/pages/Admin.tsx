import React, { useState } from "react";
import { ADMIN_EMAIL, useAuth } from "../context/AuthContext";
import Dashboard from "../dashboard/Dashboard";
import { Terminal, Lock, AlertCircle, Mail } from "lucide-react";
import { Navigate } from "react-router-dom";

export default function Admin() {
  const { user, isAdmin, login, resetPassword, loading } = useAuth();
  
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [notice, setNotice] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const accentButton = "bg-gradient-to-r from-[#8f1d24] to-[#a92b34] text-white shadow-[0_16px_35px_rgba(143,29,36,0.28)] hover:from-[#a52830] hover:to-[#bd3942]";

  // Parse active auth state
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginId || !password) {
      setErrorCode("Login credentials required.");
      setNotice("");
      return;
    }

    setLoggingIn(true);
    setErrorCode("");
    setNotice("");

    try {
      const normalizedLoginId = loginId.trim().toLowerCase();
      const loginEmail = normalizedLoginId === "myacademy" ? ADMIN_EMAIL : loginId;
      await login(loginEmail, password);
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

  const handlePasswordReset = async () => {
    const normalizedLoginId = loginId.trim().toLowerCase();
    if (!normalizedLoginId) {
      setErrorCode("Enter your email or the myacademy username first.");
      setNotice("");
      return;
    }

    const resetEmail = normalizedLoginId === "myacademy" ? ADMIN_EMAIL : normalizedLoginId;
    setSendingReset(true);
    setErrorCode("");
    setNotice("");

    try {
      await resetPassword(resetEmail);
      setNotice("If an account exists for that address, Firebase will send a password reset link.");
    } catch (err: any) {
      console.error("Firebase password reset failure:", err);
      if (err.code === "auth/invalid-email") {
        setErrorCode("Enter a valid email address or use the myacademy username.");
      } else if (err.code === "auth/too-many-requests") {
        setErrorCode("Too many reset attempts. Wait a while before trying again.");
      } else if (err.code === "auth/operation-not-allowed") {
        setErrorCode("Password reset is unavailable. Check the Firebase Authentication email/password settings.");
      } else if (err.code === "auth/user-not-found") {
        setNotice("If an account exists for that address, Firebase will send a password reset link.");
      } else {
        setErrorCode(err.message || "Could not send a password reset link. Please try again.");
      }
    } finally {
      setSendingReset(false);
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#281014] via-[#17090b] to-[#110709] px-4 py-14 sm:px-6 lg:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[min(90vw,48rem)] -translate-x-1/2 rounded-full bg-[#8f1d24]/20 blur-3xl" />
      <div className="relative w-full max-w-md rounded-3xl border border-[#633238]/80 bg-[#211012]/95 p-7 shadow-[0_28px_90px_rgba(0,0,0,0.55)] backdrop-blur sm:p-9">
        <div className="mb-8 text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#774047]/70 bg-[#36181d]/70 px-3.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.18em] text-[#e2afb2]">
            <Terminal size={14} className="text-[#e08087]" />
            <span>ADMIN ACCESS</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#fff7f7]">
            Admin Sign In
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#c5a9ac]">
            Sign in with your verified administrator account to manage your site.
          </p>
        </div>

        {errorCode && (
          <div role="alert" className="mb-6 flex items-start gap-2 rounded-xl border border-red-300/20 bg-red-950/50 p-3.5 text-sm text-[#ffb8bb]">
            <AlertCircle size={15} className="mt-0.5 flex-shrink-0" />
            <span>{errorCode}</span>
          </div>
        )}
        {notice && (
          <p role="status" className="mb-6 rounded-xl border border-emerald-700/50 bg-emerald-950/40 p-3.5 text-sm text-emerald-200">
            {notice}
          </p>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="admin-login-id" className="text-xs font-semibold tracking-wide text-[#e0c3c5]">
                Username or email
              </label>
              <input
                id="admin-login-id"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={loginId}
                onChange={(e) => {
                  setLoginId(e.target.value);
                  setErrorCode("");
                  setNotice("");
                }}
                placeholder="myacademy or you@example.com"
                className="block w-full rounded-xl border border-[#60363b] bg-[#180b0d] px-4 py-3 text-sm text-[#fff7f7] placeholder:text-[#92777a] outline-none transition focus:border-[#d2666e] focus:ring-4 focus:ring-[#8f1d24]/20"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password-credentials" className="text-xs font-semibold tracking-wide text-[#e0c3c5]">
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
                className="block w-full rounded-xl border border-[#60363b] bg-[#180b0d] px-4 py-3 text-sm text-[#fff7f7] placeholder:text-[#92777a] outline-none transition focus:border-[#d2666e] focus:ring-4 focus:ring-[#8f1d24]/20"
              />
            </div>
          </div>

          <div className="-mt-1 flex justify-center">
            <button
              type="button"
              onClick={handlePasswordReset}
              disabled={loggingIn || sendingReset}
              className="inline-flex items-center gap-2 rounded-lg border border-[#754047] bg-[#2b1418]/70 px-3.5 py-2 text-xs font-semibold text-[#e8c5c7] transition hover:border-[#b95b64] hover:bg-[#3a1a1f] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#e08087]/25 disabled:cursor-wait disabled:opacity-50"
            >
              <Mail size={14} aria-hidden="true" />
              {sendingReset ? "Sending reset link…" : "Forgot password?"}
            </button>
          </div>

          <button
            type="submit"
            disabled={loggingIn || sendingReset}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#df7178]/20 px-4 py-3 text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#e08087]/30 disabled:cursor-wait disabled:opacity-60 ${accentButton}`}
          >
            <Lock size={14} />
            <span>{loggingIn ? "Verifying credentials…" : "Sign in to dashboard"}</span>
          </button>
          <p className="text-center text-xs leading-5 text-[#987d80]">
            Administrator access is limited to the verified admin account.
          </p>
        </form>
      </div>
    </div>
  );
}
