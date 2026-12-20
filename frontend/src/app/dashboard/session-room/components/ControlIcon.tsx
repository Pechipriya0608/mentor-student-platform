export type ControlIconName =
  | "mic"
  | "mic-off"
  | "video"
  | "video-off"
  | "phone"
  | "logout";

export function ControlIcon({
  name,
}: {
  name: ControlIconName;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    className: "h-5 w-5",
    "aria-hidden": true as const,
  };

  switch (name) {
    case "mic":
      return <svg {...common}><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8" /></svg>;

    case "mic-off":
      return <svg {...common}><path d="m3 3 18 18M9 9v5a3 3 0 0 0 5.1 2.1M15 9V5a3 3 0 0 0-5.8-1M5 10a7 7 0 0 0 12 5m2-5a7 7 0 0 1-.5 2.6M12 17v5m-4 0h8" /></svg>;

    case "video":
      return <svg {...common}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3z" /></svg>;

    case "video-off":
      return <svg {...common}><path d="m3 3 18 18M10 6h4a2 2 0 0 1 2 2v1l5-3v10l-3-1.8M16 16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 .6-1.4" /></svg>;

    case "phone":
      return <svg {...common}><path d="M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 2a14 14 0 0 1-7-7l2-2z" /></svg>;

    case "logout":
      return <svg {...common}><path d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>;
  }
}