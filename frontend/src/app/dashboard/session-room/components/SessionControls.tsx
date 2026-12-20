
import { ControlIcon } from "./ControlIcon";

type SessionControlsProps = {
  toggleMic: () => void | Promise<void>;
  toggleCamera: () => void | Promise<void>;
  micOn: boolean;
  cameraOn: boolean;
  sessionEnded: boolean;
  role: string;
  endSession: () => void;
  leaveSession: () => void;
  ending: boolean;
};

export default function SessionControls({
  toggleMic,
  toggleCamera,
  micOn,
  cameraOn,
  sessionEnded,
  role,
  endSession,
  leaveSession,
  ending,
}: SessionControlsProps) {
  return (
    <div className="mt-2 flex shrink-0 flex-wrap items-center justify-center gap-2 border-t border-slate-800 pt-2">
      <button
        onClick={() => void toggleMic()}
        disabled={sessionEnded}
        aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold ${
          micOn
            ? "bg-slate-700 text-white hover:bg-slate-600"
            : "bg-red-600 text-white hover:bg-red-500"
        } disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <ControlIcon name={micOn ? "mic" : "mic-off"} />
        {micOn ? "Mute" : "Unmute"}
      </button>

      <button
        onClick={() => void toggleCamera()}
        disabled={sessionEnded}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold ${
          cameraOn
            ? "bg-slate-700 text-white hover:bg-slate-600"
            : "bg-red-600 text-white hover:bg-red-500"
        } disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <ControlIcon name={cameraOn ? "video" : "video-off"} />
        {cameraOn ? "Camera Off" : "Camera On"}
      </button>

      {role === "mentor" ? (
        <button
          onClick={endSession}
          disabled={ending || sessionEnded}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-red-600 disabled:opacity-50"
        >
          <ControlIcon name="phone" />
          {ending ? "Ending..." : "End Session"}
        </button>
      ) : (
        <button
          onClick={leaveSession}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-500"
        >
          <ControlIcon name="logout" />
          Leave Session
        </button>
      )}
    </div>
  );
}
