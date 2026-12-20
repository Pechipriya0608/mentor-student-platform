
type SessionHeaderProps = {
  role: string;
  onDashboard: () => void;
};

export default function SessionHeader({
  role,
  onDashboard,
}: SessionHeaderProps) {
  return (
    <header className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
      <div>
        <h1 className="text-xl font-bold text-teal-400">
          MentorConnect
        </h1>

        <p className="text-xs text-slate-400">
          One-on-One Live Session
        </p>

        <p className="mt-1 text-xs text-teal-300">
          Logged in as: {role === "mentor" ? "Mentor" : "Student"}
        </p>
      </div>

      <button
        onClick={onDashboard}
        className="rounded-lg bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600"
      >
        ← Dashboard
      </button>
    </header>
  );
}
