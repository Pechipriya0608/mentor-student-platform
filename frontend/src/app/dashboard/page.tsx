
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type UserData = {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    role?: string;
  };
};

export default function Dashboard() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  // Student Join Session states
  const [joinLink, setJoinLink] = useState("");
  const [joinError, setJoinError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const { data, error } = await supabase.auth.getUser();

      if (!active) return;

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setUser(data.user as UserData);
      setLoggingOut(false);
      setLogoutError("");
      setLoading(false);
    }

    void checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        router.replace("/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, supabase]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      const { error } = await supabase.auth.signOut({
        scope: "local",
      });

      if (error) {
        throw error;
      }

      setUser(null);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);

      setLogoutError(
        error instanceof Error
          ? error.message
          : "Logout failed. Please try again."
      );

      setLoggingOut(false);
    }
  }

  // Student Join Session
  function handleJoinSession(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setJoinError("");

    try {
      const pastedUrl = new URL(joinLink.trim());

      const token = pastedUrl.searchParams.get("join");

      if (
        pastedUrl.origin !== window.location.origin ||
        pastedUrl.pathname !== "/dashboard/sessions" ||
        !token
      ) {
        setJoinError("Please enter a valid session link shared by your mentor.");
        return;
      }

      router.push(
        `/dashboard/sessions?join=${encodeURIComponent(token)}`
      );
    } catch {
      setJoinError("Please enter a valid session link.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Loading dashboard...
      </div>
    );
  }

  if (!user) return null;

  const fullName = user.user_metadata?.full_name || "User";
  const role = user.user_metadata?.role || "Student";

  const isMentor = role.toLowerCase() === "mentor";
  const isStudent = role.toLowerCase() === "student";

  const features = isMentor
    ? [
        {
          icon: "📅",
          title: "Session Management",
          description: "Manage your one-on-one mentoring sessions.",
          available: true,
          link: "/dashboard/sessions",
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/10 p-5">
          <div>
            <h1 className="text-2xl font-bold text-teal-300">
              MentorConnect
            </h1>

            <p className="mt-1 text-sm">
              1-on-1 Mentor-Student Platform
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </header>

        {logoutError && (
          <p className="mb-5 rounded-lg bg-red-500/20 p-3 text-red-200">
            {logoutError}
          </p>
        )}

        {/* Welcome Section */}
        <section className="mb-8 rounded-2xl bg-gradient-to-r from-teal-700 to-teal-500 p-8">
          <p className="text-sm">
            Welcome to your dashboard
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Hello, {fullName}!
          </h2>

          <p className="mt-3">
            Continue your learning and collaboration journey.
          </p>
        </section>

        {/* Profile and Account */}
        <section className="grid gap-5 md:grid-cols-2">

          {/* Profile */}
          <div className="rounded-2xl bg-white p-6 text-slate-900">
            <div className="mb-4 text-3xl">👤</div>

            <h3 className="mb-4 text-lg font-bold">
              Your Profile
            </h3>

            <p className="mb-2 text-slate-600">
              Name: {fullName}
            </p>

            <p className="mb-2 text-slate-600">
              Email: {user.email}
            </p>

            <p className="text-slate-600">
              Role: {role}
            </p>
          </div>

          {/* Account */}
          <div className="rounded-2xl bg-white p-6 text-slate-900">
            <div className="mb-4 text-3xl">🎓</div>

            <h3 className="mb-4 text-lg font-bold">
              Your Account
            </h3>

            <span className="inline-block rounded-full bg-teal-100 px-4 py-2 text-sm font-semibold text-teal-800">
              {role}
            </span>

            <p className="mt-4 text-slate-600">
              Your account is successfully connected to MentorConnect.
            </p>
          </div>

        </section>

        {/* Student Join Session */}
        {isStudent && (
          <section className="mt-8 rounded-2xl bg-white p-6 text-slate-900 shadow-lg">

            <div className="mb-4 text-3xl">
              🔗
            </div>

            <h3 className="text-xl font-bold">
              Join a Session
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Enter the session link shared by your mentor.
            </p>

            <form
              onSubmit={handleJoinSession}
              className="mt-5 space-y-4"
            >
              <input
                type="url"
                value={joinLink}
                onChange={(e) => {
                  setJoinLink(e.target.value);
                  setJoinError("");
                }}
                placeholder=" "
                className="w-full rounded-lg border border-gray-300 p-3 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                required
              />

              {joinError && (
                <p className="text-sm text-red-600">
                  {joinError}
                </p>
              )}

              <button
                type="submit"
                className="rounded-lg bg-teal-600 px-6 py-3 font-semibold text-white transition hover:bg-teal-700"
              >
                Join Session →
              </button>
            </form>

          </section>
        )}

        {/* Mentor Features */}
        {features.length > 0 && (
          <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl bg-white p-6 shadow-lg text-slate-900"
              >
                <div className="text-3xl">
                  {feature.icon}
                </div>

                <h3 className="mt-3 font-bold">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {feature.description}
                </p>

                {feature.available && (
                  <button
                    type="button"
                    onClick={() => router.push(feature.link)}
                    className="mt-5 rounded-lg bg-teal-600 px-5 py-2 font-semibold text-white hover:bg-teal-700"
                  >
                    Open →
                  </button>
                )}
              </div>
            ))}
          </section>
        )}

      </div>
    </main>
  );
}
