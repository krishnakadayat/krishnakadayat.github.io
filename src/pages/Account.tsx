import React, { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AlertCircle, BookOpen, Download, LogOut, UserRound } from "lucide-react";
import { ADMIN_EMAIL, useAuth } from "../context/AuthContext";
import { getStudentEnrollments } from "../services/enrollmentService";
import { StudentEnrollment } from "../types";
import { downloadCourseNote } from "../services/courseService";

interface AccountProps {
  initialMode?: "login" | "register";
}

export default function Account({ initialMode = "login" }: AccountProps) {
  const { user, loading, isAdmin, login, register, logout } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [resetStage, setResetStage] = useState<"email" | "code" | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleCourseNoteDownload = async (courseId: string, courseTitle: string) => {
    if (!user) return;
    setError("");
    try {
      const file = await downloadCourseNote(user, courseId);
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${courseTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-notes.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Could not download the course note.");
    }
  };

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!user || isAdmin) {
      setEnrollments([]);
      return;
    }

    let active = true;
    setAccountLoading(true);
    getStudentEnrollments(user)
      .then((items) => {
        if (active) setEnrollments(items);
      })
      .catch((requestError: Error) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setAccountLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isAdmin]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      if (resetStage === "email") {
        const response = await fetch("/api/auth/student-password-reset/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const result = await response.json() as { error?: string; message?: string };
        if (!response.ok) throw new Error(result.error || "Could not send a verification code.");
        setResetStage("code");
        setNotice(result.message || "If a student account exists for that email, a verification code has been sent.");
        return;
      }

      if (resetStage === "code") {
        const response = await fetch("/api/auth/student-password-reset/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, code: resetCode, password: newPassword }),
        });
        const result = await response.json() as { error?: string; message?: string };
        if (!response.ok) throw new Error(result.error || "Could not reset the password.");
        setResetStage(null);
        setResetCode("");
        setNewPassword("");
        setPassword("");
        setNotice(result.message || "Your password has been reset. You can now sign in.");
        return;
      }

      if (mode === "register") {
        await register(name, email, password);
        setNotice("Your student account has been created.");
      } else {
        await login(email, password);
      }
    } catch (authError) {
      const code = (authError as { code?: string }).code;
      const messages: Record<string, string> = {
        "auth/email-already-in-use": "An account already exists for this email.",
        "auth/invalid-email": "Enter a valid email address.",
        "auth/invalid-credential": "The email or password is incorrect.",
        "auth/operation-not-allowed": "Email/Password sign-in is disabled. Enable it in Firebase Console under Authentication > Sign-in method.",
        "auth/weak-password": "Choose a password with at least 6 characters.",
      };
      setError(messages[code || ""] || (authError instanceof Error ? authError.message : "Could not authenticate."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">Checking your account…</div>;
  }

  if (user) {
    return (
      <section className="min-h-screen bg-zinc-50/40 dark:bg-zinc-950 px-4 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col gap-5 rounded-2xl border border-[#4a171b] bg-[#211011] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#3b171a] text-[#efcfd1]">
                <UserRound size={22} />
              </span>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#c68f93]">
                  {isAdmin ? "Administrator account" : "Student account"}
                </p>
                <h1 className="mt-1 text-xl font-bold">{user.displayName || user.email}</h1>
              </div>
            </div>
            <div className="flex gap-3">
              {isAdmin && (
                <Link to="/admin" className="rounded-lg bg-[#8f1d24] px-4 py-2 text-sm font-semibold hover:bg-[#a52830]">
                  Admin dashboard
                </Link>
              )}
              <button onClick={logout} className="inline-flex items-center gap-2 rounded-lg border border-[#704044] px-4 py-2 text-sm text-[#efcfd1] hover:bg-[#351417]">
                <LogOut size={15} /> Sign out
              </button>
            </div>
          </div>

          {!user.emailVerified && !isAdmin && (
            <p className="mt-6 rounded-xl border border-amber-900/50 bg-amber-950/20 p-4 text-sm text-amber-300">
              {user.email?.toLowerCase() === ADMIN_EMAIL
                ? `Verify the link sent to ${user.email}, then reload this page to enable admin access.`
                : `Verify your email using the link sent to ${user.email} to complete your student account setup.`}
            </p>
          )}
          {notice && (
            <p className="mt-6 rounded-xl border border-emerald-800 bg-emerald-950/30 p-4 text-sm text-emerald-300">{notice}</p>
          )}

          {new URLSearchParams(location.search).get("checkout") === "success" && (
            <div className="mt-6 rounded-xl border border-emerald-800 bg-emerald-950/40 p-4 text-sm text-emerald-200">
              Payment completed. Your enrollment will appear below after Stripe confirms it.
            </div>
          )}

          <div className="mt-10 flex items-end justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">Student portal</p>
              <h2 className="mt-1 text-2xl font-bold text-zinc-900 dark:text-white">My courses</h2>
            </div>
            {!isAdmin && (
              <Link to="/courses" className="text-sm font-semibold text-[#a52830] hover:underline">Browse courses</Link>
            )}
          </div>

          {isAdmin ? (
            <p className="py-8 text-sm text-zinc-500">Use the admin dashboard to manage the course catalog.</p>
          ) : accountLoading ? (
            <p className="py-8 text-sm text-zinc-500">Loading your enrollments…</p>
          ) : error ? (
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-900/50 bg-red-950/20 p-4 text-sm text-red-400">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          ) : enrollments.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-800">
              <BookOpen size={28} className="mx-auto text-zinc-400" />
              <p className="mt-3 font-semibold text-zinc-800 dark:text-zinc-200">No courses yet</p>
              <p className="mt-1 text-sm text-zinc-500">Enroll in a course and it will appear here.</p>
              <Link to="/courses" className="mt-5 inline-flex rounded-lg bg-[#8f1d24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a52830]">
                Explore courses
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {enrollments.map(({ course, enrolledAt }) => (
                <article key={course.id} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                  <p className="font-mono text-[10px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Enrolled</p>
                  <h3 className="mt-2 text-lg font-bold text-zinc-900 dark:text-white">{course.title}</h3>
                  <p className="mt-2 text-sm text-zinc-500">{course.description}</p>
                  <p className="mt-4 text-xs text-zinc-400">Enrolled {new Date(enrolledAt).toLocaleDateString()}</p>
                  {course.notesAvailable && course.id && (
                    <button
                      type="button"
                      onClick={() => course.id && handleCourseNoteDownload(course.id, course.title)}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#8f1d24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a52830]"
                    >
                      <Download size={14} /> Download course notes
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-[#17090b] px-4 py-14 sm:py-20">
      <div className="mx-auto max-w-md rounded-2xl border border-[#4a171b] bg-[#241113]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-9">
        <p className="text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#c68f93]">Krishna Academy</p>
        <h1 className="mt-3 text-center text-2xl font-bold text-white">
          {resetStage === "email"
            ? "Reset your password"
            : resetStage === "code"
              ? "Verify your code"
              : mode === "register"
                ? "Create your student account"
                : "Welcome back"}
        </h1>
        <p className="mt-2 text-center text-sm text-[#b99fa1]">
          {resetStage === "email"
            ? "We’ll email a one-time code to your student account."
            : resetStage === "code"
              ? `Enter the six-digit code sent to ${email}.`
              : mode === "register"
                ? "Register to enroll in and manage your courses."
                : "Sign in to view your courses and enrollments."}
        </p>

        {(error || notice) && (
          <div className={`mt-6 flex items-start gap-2 rounded-xl border p-3.5 text-sm ${error ? "border-red-900/50 bg-red-950/20 text-red-400" : "border-emerald-800 bg-emerald-950/30 text-emerald-300"}`}>
            {error && <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            <span>{error || notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {resetStage === "code" ? (
            <>
              <label className="block text-xs font-medium text-[#d7b5b7]">
                One-time code
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#704044] bg-[#17090b] px-3.5 py-3 text-sm text-white outline-none focus:border-[#c53b44]"
                />
              </label>
              <label className="block text-xs font-medium text-[#d7b5b7]">
                New password
                <input
                  required
                  type="password"
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#704044] bg-[#17090b] px-3.5 py-3 text-sm text-white outline-none focus:border-[#c53b44]"
                />
              </label>
            </>
          ) : (
            <>
              {resetStage === null && mode === "register" && (
                <label className="block text-xs font-medium text-[#d7b5b7]">
                  Name
                  <input required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#704044] bg-[#17090b] px-3.5 py-3 text-sm text-white outline-none focus:border-[#c53b44]" />
                </label>
              )}
              <label className="block text-xs font-medium text-[#d7b5b7]">
                {resetStage === "email" ? "Student account email" : "Email"}
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#704044] bg-[#17090b] px-3.5 py-3 text-sm text-white outline-none focus:border-[#c53b44]"
                />
              </label>
              {resetStage === null && (
                <label className="block text-xs font-medium text-[#d7b5b7]">
                  Password
                  <input required type="password" minLength={6} autoComplete={mode === "register" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 w-full rounded-lg border border-[#704044] bg-[#17090b] px-3.5 py-3 text-sm text-white outline-none focus:border-[#c53b44]" />
                </label>
              )}
            </>
          )}
          <button type="submit" disabled={submitting} className="w-full rounded-lg bg-[#8f1d24] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#a52830] disabled:cursor-wait disabled:opacity-60">
            {submitting
              ? "Please wait…"
              : resetStage === "email"
                ? "Send verification code"
                : resetStage === "code"
                  ? "Reset password"
                  : mode === "register"
                    ? "Create account"
                    : "Sign in"}
          </button>
        </form>

        {resetStage === null && mode === "login" && (
          <p className="mt-4 text-center text-sm">
            <button onClick={() => { setError(""); setNotice(""); setResetStage("email"); }} className="font-semibold text-[#efcfd1] underline underline-offset-4">
              Forgot password?
            </button>
          </p>
        )}
        {resetStage === null ? (
          <p className="mt-5 text-center text-sm text-[#b99fa1]">
            {mode === "register" ? "Already registered?" : "New to the academy?"}{" "}
            <button onClick={() => { setError(""); setResetStage(null); setMode(mode === "register" ? "login" : "register"); }} className="font-semibold text-[#efcfd1] underline underline-offset-4">
              {mode === "register" ? "Sign in" : "Create an account"}
            </button>
          </p>
        ) : (
          <div className="mt-5 flex justify-center gap-5 text-sm text-[#b99fa1]">
            {resetStage === "code" && (
              <button onClick={() => { setError(""); setNotice(""); setResetCode(""); setResetStage("email"); }} className="font-semibold text-[#efcfd1] underline underline-offset-4">
                Send a new code
              </button>
            )}
            <button onClick={() => { setError(""); setNotice(""); setResetStage(null); }} className="font-semibold text-[#efcfd1] underline underline-offset-4">
              Back to sign in
            </button>
          </div>
        )}
        <p className="mt-4 text-center text-xs text-[#8e6e71]">
          <Link to="/admin" className="hover:text-[#d7b5b7]">Admin sign in</Link>
        </p>
      </div>
    </section>
  );
}
