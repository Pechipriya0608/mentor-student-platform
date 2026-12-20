type SessionAlertsProps = {
  mediaError: string;
  actionError: string;
};

export default function SessionAlerts({
  mediaError,
  actionError,
}: SessionAlertsProps) {
  if (!mediaError && !actionError) {
    return null;
  }

  return (
    <p className="mb-2 shrink-0 rounded-lg bg-red-900/40 p-2 text-sm text-red-300">
      {mediaError || actionError}
    </p>
  );
}