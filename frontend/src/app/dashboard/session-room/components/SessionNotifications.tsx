
type Notification = {
  id: number;
  text: string;
};

type SessionNotificationsProps = {
  role: string;
  notifications: Notification[];
};

export default function SessionNotifications({
  role,
  notifications,
}: SessionNotificationsProps) {
  if (role !== "mentor" || notifications.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed left-1/2 top-5 z-50 flex w-[90%] max-w-md -translate-x-1/2 flex-col gap-2">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className="rounded-xl border border-teal-500 bg-slate-900 px-5 py-4 text-center text-sm font-semibold text-teal-300 shadow-xl"
        >
          <span className="mr-2">🔔</span>
          {notification.text}
        </div>
      ))}
    </div>
  );
}
