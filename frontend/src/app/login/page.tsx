
"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateEmail = (value: string) => {
    const pattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;

    if (!value.trim()) return "Email address is required.";

    if (!pattern.test(value.trim())) {
      return "Enter a valid Gmail address (example: name123@gmail.com).";
    }

    return "";
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setAuthError("");

    const validationError = validateEmail(email);
    setEmailError(validationError);

    if (validationError) return;

    if (!password) {
      setAuthError("Password is required.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setAuthError(error.message);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setAuthError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl md:grid-cols-2">

        {/* Left Design Section */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 p-10 text-white md:flex">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border-[35px] border-white/10" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full border-[35px] border-teal-300/10" />

          <div className="relative z-10">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-xl font-bold text-teal-800">
                M
              </div>
              <span className="text-xl font-bold tracking-wide">
                MentorConnect
              </span>
            </div>

            <h1 className="text-4xl font-bold leading-tight">
              Welcome Back.
              <span className="block text-teal-300">Keep Growing.</span>
            </h1>

            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-200">
              Continue your learning journey. Connect with mentors, share
              knowledge, and achieve your goals through one-on-one sessions.
            </p>
          </div>

          <div className="relative z-10 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
            <p className="text-lg font-semibold">
              Every expert was once a beginner.
            </p>
            <p className="mt-2 text-sm text-slate-200">
              Sign in and continue building your future with MentorConnect.
            </p>
          </div>
        </div>

        {/* Login Form */}
        <div className="flex flex-col justify-center px-7 py-8 sm:px-10 md:px-11">
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
              Welcome Back
            </p>

            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Login to Your Account
            </h2>

            <p className="mt-2 text-xs text-slate-500">
              Enter your details to continue to MentorConnect.
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Email Address <span className="text-red-500">*</span>
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);

                  if (emailError) {
                    setEmailError(validateEmail(e.target.value));
                  }
                }}
                onBlur={() => setEmailError(validateEmail(email))}
                placeholder="name123@gmail.com"
                required
                autoComplete="email"
                aria-invalid={!!emailError}
                className={`w-full rounded-lg border bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:bg-white focus:ring-2 ${
                  emailError
                    ? "border-red-500 focus:border-red-500 focus:ring-red-100"
                    : "border-slate-200 focus:border-teal-600 focus:ring-teal-100"
                }`}
              />

              {emailError && (
                <p className="mt-1 text-xs font-medium text-red-600" role="alert">
                  {emailError}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Password <span className="text-red-500">*</span>
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-teal-700"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c5 0 9 5 9 7a10.8 10.8 0 0 1-2.16 3.18" />
                      <path d="M6.61 6.61C4.2 8.08 3 10.7 3 12c0 2 4 7 9 7a9.8 9.8 0 0 0 4.39-1.04" />
                      <path d="m2 2 20 20" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {authError && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
                {authError}
              </p>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gradient-to-r from-teal-700 to-teal-500 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:-translate-y-0.5 hover:from-teal-800 hover:to-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Logging In..." : "Login"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Don't have an account?{" "}
            <Link
              href="/signup"
              className="font-bold text-teal-700 hover:text-teal-900"
            >
              Create Account
            </Link>
          </p>

          <p className="mt-5 text-center text-[10px] text-slate-400">
            © 2026 MentorConnect. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}
