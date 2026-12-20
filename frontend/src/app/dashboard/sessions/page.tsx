
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Session = {
  id: string;
  mentor_id: string;
  student_id: string | null;
  scheduled_at: string;
  status: string;
  join_token: string;
  started_at: string | null;
  ended_at: string | null;
};

export default function SessionsPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [scheduledAt, setScheduledAt] = useState("");
  const [sessionTitle, setSessionTitle] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  async function loadSessions(id: string, currentRole: string) {
    const column =
      currentRole === "mentor" ? "mentor_id" : "student_id";

    const { data, error: sessionError } = await supabase
      .from("sessions")
      .select("*")
      .eq(column, id)
      .order("scheduled_at", { ascending: true });

    if (sessionError) {
      setError(sessionError.message);
      return;
    }

    setSessions((data || []) as Session[]);
  }

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } =
        await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

      if (profileError || !profile) {
        if (active) {
          setError("Unable to load your profile.");
          setLoading(false);
        }
        return;
      }

      if (!active) return;

      setUserId(user.id);
      setRole(profile.role);

      // Student joins through a shared link.
      const joinToken = new URLSearchParams(
        window.location.search
      ).get("join");

      if (joinToken) {
        if (profile.role !== "student") {
          setError("Only students can join using a shared link.");
          setLoading(false);
          return;
        }

        setJoining(true);

        const { data: sessionId, error: joinError } =
          await supabase.rpc("join_session", {
            p_join_token: joinToken,
          });

        if (joinError) {
          setError(joinError.message);
          setJoining(false);
          setLoading(false);
          return;
        }

       if (!sessionId || typeof sessionId !== "string") {
  setError("Unable to get the session ID.");
  setJoining(false);
  setLoading(false);
  return;
}

// Navigate with a clean URL and fresh page state.
window.location.replace(
  `/dashboard/session-room?sessionId=${encodeURIComponent(sessionId)}`
);
return;
      }

      await loadSessions(user.id, profile.role);

      if (active) {
        setLoading(false);
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, [supabase, router]);

  async function refreshSessions() {
    await loadSessions(userId, role);
  }

  async function createSession(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!scheduledAt) {
      if (!sessionTitle.trim()) {
  setError("Please enter a session title.");
  return;
}
      setError("Please select a session date and time.");
      return;
    }

    if (new Date(scheduledAt) <= new Date()) {
      setError("Please select a future date and time.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const { data, error: createError } = await supabase.rpc(
  "create_mentor_session",
  {
    p_scheduled_at: new Date(scheduledAt).toISOString(),
    p_title: sessionTitle.trim(),
  }
);

    if (createError) {
      setError(createError.message);
      setSaving(false);
      return;
    }

    const createdSession = Array.isArray(data)
      ? data[0]
      : data;

    if (!createdSession?.join_token) {
      setError("Session created, but the joining link was not returned.");
      setSaving(false);
      return;
    }

    const link =
      `${window.location.origin}/dashboard/sessions?join=${createdSession.join_token}`;

    try {
      await navigator.clipboard.writeText(link);
      setMessage("Session created! Joining link copied successfully.");
    } catch {
      setMessage(`Session created! Copy this link: ${link}`);
    }

    setScheduledAt("");
    await refreshSessions();
    setSaving(false);
  }

  async function endSession(sessionId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to end this entire session?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    const { error: endError } = await supabase.rpc(
      "end_mentor_session",
      {
        p_session_id: sessionId,
      }
    );

    if (endError) {
      setError(endError.message);
      return;
    }

    setMessage("Session ended successfully.");
    await refreshSessions();
  }

  async function copyLink(token: string) {
    const link =
      `${window.location.origin}/dashboard/sessions?join=${token}`;

    try {
      await navigator.clipboard.writeText(link);
      setMessage("Session link copied successfully!");
      setError("");
    } catch {
      setMessage(`Copy this session link: ${link}`);
    }
  }

  function openSession(sessionId: string) {
    router.push(
      `/dashboard/session-room?sessionId=${sessionId}`
    );
  }

  if (loading || joining) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-600">
          {joining ? "Joining session..." : "Loading sessions..."}
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10">
      <div className="mx-auto max-w-4xl">

        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 rounded-lg bg-slate-800 px-5 py-3 font-semibold text-white hover:bg-slate-700"
        >
          ← Back to Dashboard
        </button>

        <h1 className="mb-2 text-3xl font-bold text-gray-900">
          Session Management
        </h1>

        <p className="mb-8 text-gray-600">
          Manage your one-on-one mentoring sessions.
        </p>

        {message && (
          <div className="mb-4 break-words rounded-lg bg-green-100 p-3 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-4 break-words rounded-lg bg-red-100 p-3 text-red-700">
            {error}
          </div>
        )}

        {role === "mentor" && (
          <section className="mb-8 rounded-xl bg-white p-6 shadow">
            <h2 className="mb-5 text-xl font-semibold text-gray-900">
              Create a Session Link
            </h2>

            <form
              onSubmit={createSession}
              className="space-y-4"
            >
              <div>
  <label className="mb-2 block font-medium text-gray-700">
    Session Title
  </label>

  <input
    type="text"
    value={sessionTitle}
    onChange={(e) => setSessionTitle(e.target.value)}
    placeholder="Enter session title"
    className="w-full rounded-lg border border-gray-300 p-3 text-gray-900"
    required
  />
</div>
              <div>
                <label className="mb-2 block font-medium text-gray-700">
                  Select Date and Time
                </label>

                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) =>
                    setScheduledAt(e.target.value)
                  }
                  min={new Date(
                    Date.now() -
                    new Date().getTimezoneOffset() * 60000
                  )
                    .toISOString()
                    .slice(0, 16)}
                  className="w-full rounded-lg border border-gray-300 p-3 text-gray-900"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Creating Session..."
                  : "Create Session Link"}
              </button>
            </form>
          </section>
        )}

        <section className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-semibold text-gray-900">
            {role === "mentor" ? "My Created Sessions" : "My Sessions"}
          </h2>

          {sessions.length === 0 ? (
            <p className="text-gray-600">
              No sessions found.
            </p>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <p className="mb-2 font-medium text-gray-900">
                    Session Date:{" "}
                    {new Date(
                      session.scheduled_at
                    ).toLocaleString()}
                  </p>

                  <p className="mb-4">
                    Status:{" "}
                    <span className="font-semibold capitalize">
                      {session.status}
                    </span>
                  </p>

                  {session.student_id && role === "mentor" && (
                    <p className="mb-3 text-sm text-gray-600">
                      Student has joined this session.
                    </p>
                  )}

                  {role === "mentor" &&
                    session.status !== "completed" && (
                      <div className="flex flex-wrap gap-3">
                        <button
                          onClick={() =>
                            copyLink(session.join_token)
                          }
                          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                        >
                          Copy Session Link
                        </button>

                        <button
                          onClick={() =>
                            openSession(session.id)
                          }
                          className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
                        >
                          Open Session
                        </button>

                        <button
                          onClick={() =>
                            endSession(session.id)
                          }
                          className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                        >
                          End Session
                        </button>
                      </div>
                    )}

                  {role === "student" &&
                    session.status !== "completed" && (
                      <button
                        onClick={() =>
                          openSession(session.id)
                        }
                        className="rounded-lg bg-green-600 px-4 py-2 text-white hover:bg-green-700"
                      >
                        Join Session
                      </button>
                    )}

                  {session.status === "completed" && (
                    <p className="font-medium text-gray-500">
                      This session has ended.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
