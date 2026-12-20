
import type { RefObject } from "react";

type VideoPanelProps = {
  remoteVideoRef: RefObject<HTMLVideoElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  remoteVideoOn: boolean;
  cameraOn: boolean;
  role: string;
  fullName: string;
  micOn: boolean;
  mediaError: string;
};

export default function VideoPanel({
  remoteVideoRef,
  videoRef,
  remoteVideoOn,
  cameraOn,
  role,
  fullName,
  micOn,
  mediaError,
}: VideoPanelProps) {
  return (
    <>
      {/* TWO VIDEO TILES */}
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-2 gap-2">
        {/* Remote participant */}
        <div className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`absolute inset-0 h-full w-full object-cover ${
              remoteVideoOn ? "opacity-100" : "opacity-0"
            }`}
          />

          {!remoteVideoOn && (
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-lg font-semibold text-slate-300">
                {role === "mentor" ? "S" : "M"}
              </div>

              <p className="px-1 text-xs text-slate-300">
                Waiting for {role === "mentor" ? "student" : "mentor"}
              </p>
            </div>
          )}

          <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-white">
            {role === "mentor" ? "Student" : "Mentor"}
          </span>
        </div>

        {/* Local participant */}
        <div className="relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`absolute inset-0 h-full w-full object-cover ${
              cameraOn ? "opacity-100" : "opacity-0"
            }`}
          />

          {!cameraOn && (
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-500/15 text-lg font-semibold text-teal-300">
                {fullName.slice(0, 1).toUpperCase()}
              </div>

              <p className="px-1 text-xs text-slate-300">
                Camera is off
              </p>
            </div>
          )}

          <span className="absolute bottom-2 left-2 max-w-[90%] truncate rounded-md bg-black/70 px-2 py-1 text-[10px] font-medium text-white">
            You · {fullName}
          </span>

          <span
            className={`absolute right-2 top-2 rounded-md px-2 py-1 text-[10px] ${
              micOn ? "bg-emerald-500/80" : "bg-red-500/80"
            }`}
          >
            {micOn ? "Mic on" : "Muted"}
          </span>
        </div>
      </div>

      {mediaError && (
        <p className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {mediaError}
        </p>
      )}
    </>
  );
}
