
"use client";
import CodeOutput from "./components/CodeOutput";
import { ControlIcon } from "./components/ControlIcon";
import ChatPanel from "./components/ChatPanel";
import CodeEditor from "./components/CodeEditor";
import VideoPanel from "./components/VideoPanel";
import SessionControls from "./components/SessionControls";
import SessionHeader from "./components/SessionHeader";
import SessionNotifications from "./components/SessionNotifications";
import SessionAlerts from "./components/SessionAlerts";
import { useCodeSync } from "@/hooks/useCodeSync";
import { useOutputSync } from "@/hooks/useOutputSync";
import { useSessionPresence } from "@/hooks/useSessionPresence";
import { Suspense, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Editor from "@monaco-editor/react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { socket } from "@/lib/socket";

type Message = {
  id: string;
  senderId: string;
  sender: string;
  text: string;
  time: string;
  createdAt: string;
};

type MessageRow = {
  id: string | number;
  sender_id: string;
  content: string;
  created_at: string;
};

type SessionData = {
  id: string;
  mentor_id: string;
  student_id: string | null;
  status: string;
  ended_at: string | null;
};

type SessionPresence = {
  user_id?: string;
  full_name?: string;
  role?: string;
  is_editing?: boolean;
};

type CodeSnapshotRow = {
  session_id: string;
  code: string;
  language: string;
  updated_by: string;
  updated_at: string;
};

type Notification = {
  id: number;
  text: string;
};

const starterCode: Record<string, string> = {
  javascript: 'console.log("Hello, World!");',
  python: 'print("Hello, World!")',
  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`,
  c: `#include <stdio.h>

int main() {
    printf("Hello, World!\\n");
    return 0;
}`,
  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}`,
  typescript: 'console.log("Hello, World!");',
  
};

type ControlIconName =
  | "mic"
  | "mic-off"
  | "video"
  | "video-off"
  | "phone"
  | "logout";



function SessionRoomContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [supabase] = useState(() => createClient());

  const sessionId = searchParams.get("sessionId");

  const videoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  const cameraStream = useRef<MediaStream | null>(null);
  const micStream = useRef<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const peerPresentRef = useRef(false);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const mediaSendersRef = useRef<{
  audio: RTCRtpSender | null;
  video: RTCRtpSender | null;
} | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const notificationTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  const notificationId = useRef(0);

 
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(starterCode.javascript);
  const [programInput, setProgramInput] = useState("");
  const changeLanguage = (newLanguage: string) => {
  if (!starterCode[newLanguage]) return;

  setLanguage(newLanguage);
  setCode(starterCode[newLanguage]);
};
  const [output, setOutput] = useState("Run your code to see output.");
  const [codeSyncReady, setCodeSyncReady] = useState(false);
  const [codeSyncError, setCodeSyncError] = useState("");
  const [editingNames, setEditingNames] = useState<string[]>([]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatError, setChatError] = useState("");

  const [micOn, setMicOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [mediaError, setMediaError] = useState("");
  const [callStarted, setCallStarted] = useState(false);
  const [remoteVideoOn, setRemoteVideoOn] = useState(false);
  const [callStatus, setCallStatus] = useState("Waiting to start call");

  const [role, setRole] = useState("");
  const [userId, setUserId] = useState("");
  const [fullName, setFullName] = useState("");

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [session, setSession] = useState<SessionData | null>(null);

  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState(false);
  const [actionError, setActionError] = useState("");
  useCodeSync({
  supabase,
  sessionId: session?.id ?? null,
  userId,
  sessionEnded,
  code,
  language,
  codeSyncReady,
  setCode,
  setLanguage,
  setCodeSyncReady,
  setCodeSyncError,
});
const { publishOutput } = useOutputSync({
  supabase,
  sessionId: session?.id ?? null,
  userId,
  sessionEnded,
  setOutput,
});

 function showTemporaryNotification(text: string) {
  // Do not show student join/leave notifications to mentors.
  if (role === "mentor") return;

  const id = ++notificationId.current;

  setNotifications((previous) => [...previous, { id, text }]);

  const timer = setTimeout(() => {
    setNotifications((previous) =>
      previous.filter((item) => item.id !== id)
    );

    notificationTimers.current.delete(id);
  }, 5000);

  notificationTimers.current.set(id, timer);
}
const { handleCodeChange: updateCodeWithPresence } = useSessionPresence({  supabase,
  sessionId: session?.id ?? null,
  userId,
  fullName,
  role,
  sessionEnded,
  showTemporaryNotification,
  setEditingNames,
});

  // Session validation
  useEffect(() => {
    let active = true;

    async function loadSession() {
      if (!sessionId) {
        router.replace("/dashboard/sessions");
        return;
      }

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", user.id)
          .single();

        if (profileError || !profile) {
          throw new Error("Unable to verify your account role.");
        }

        const { data: sessionData, error: sessionError } = await supabase
          .from("sessions")
          .select("id, mentor_id, student_id, status, ended_at")
          .eq("id", sessionId)
          .maybeSingle();

        if (sessionError || !sessionData) {
          throw new Error("Session not found or you do not have access.");
        }

        const isMentor =
          profile.role === "mentor" && sessionData.mentor_id === user.id;

        const isStudent =
          profile.role === "student" && sessionData.student_id === user.id;

        if (!isMentor && !isStudent) {
          throw new Error("You are not a participant in this session.");
        }

        if (active) {
          setRole(profile.role);
          setUserId(user.id);
          setFullName(profile.full_name || "User");
          setSession(sessionData as SessionData);

          if (sessionData.ended_at || sessionData.status === "completed") {
            setSessionEnded(true);
          }
        }
      } catch (error) {
        if (active) {
          setActionError(
            error instanceof Error ? error.message : "Unable to open this session."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSession();

    return () => {
      active = false;
    };
  }, [sessionId, router, supabase]);


  // Real-time chat
  useEffect(() => {
    if (!session?.id || !userId || !fullName || sessionEnded) return;

    let active = true;
    let removeChatChannel: (() => void) | undefined;

    async function setupChat() {
      setChatError("");

      const participantIds = [
        session!.mentor_id,
        session!.student_id,
      ].filter((id): id is string => Boolean(id));

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", participantIds);

      if (profilesError) {
        if (active) setChatError("Unable to load participant names.");
        return;
      }

      const participantNames: Record<string, string> = {};

      profiles?.forEach((profile) => {
        participantNames[profile.id] = profile.full_name || "User";
      });

      participantNames[userId] = fullName;

      function formatMessage(row: MessageRow): Message {
        return {
          id: String(row.id),
          senderId: row.sender_id,
          sender: participantNames[row.sender_id] || "User",
          text: row.content,
          time: new Date(row.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          createdAt: row.created_at,
        };
      }

      function addMessage(row: MessageRow) {
        if (!active) return;

        const formatted = formatMessage(row);

        setMessages((previous) => {
          const withoutDuplicate = previous.filter((item) => item.id !== formatted.id);

          return [...withoutDuplicate, formatted].sort(
            (a, b) =>
              new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        });
      }

      const channel = supabase
        .channel(`chat:${session!.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `session_id=eq.${session!.id}`,
          },
          (payload) => addMessage(payload.new as MessageRow)
        )
.subscribe(async (status, err) => {
  console.log("Chat subscription status:", status);

  if (err) {
    console.error("Chat subscription error:", err);
  }          if (status === "SUBSCRIBED") {
            const { data, error } = await supabase
              .from("messages")
              .select("id, sender_id, content, created_at")
              .eq("session_id", session!.id)
              .order("created_at", { ascending: true });

            if (!active) return;

            if (error) {
              setChatError("Unable to load previous messages.");
              return;
            }

            data?.forEach((row) => addMessage(row as MessageRow));
          }

          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            if (active) setChatError("Chat connection failed. Please refresh the page.");
          }
        });

      return () => {
        void supabase.removeChannel(channel);
      };
    }

    void setupChat().then((cleanup) => {
      removeChatChannel = cleanup;
    });

    return () => {
      active = false;
      removeChatChannel?.();
    };
  }, [
    session?.id,
    session?.mentor_id,
    session?.student_id,
    userId,
    fullName,
    sessionEnded,
    supabase,
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  function handleCodeChange(value: string) {
  updateCodeWithPresence(value, setCode);
}
  // Detect mentor ending session
  useEffect(() => {
    if (!session?.id || role !== "student" || sessionEnded) return;

    let active = true;

    async function checkSessionStatus() {
      const { data, error } = await supabase
        .from("sessions")
        .select("status, ended_at")
        .eq("id", session!.id)
        .maybeSingle();

      if (
        active &&
        !error &&
        data &&
        (data.ended_at || data.status === "completed")
      ) {
        setSessionEnded(true);
      }
    }

    void checkSessionStatus();

    const interval = window.setInterval(() => {
      void checkSessionStatus();
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [session?.id, role, sessionEnded, supabase]);

 
  // =========================
  // WEBRTC VIDEO AND AUDIO
  // =========================

 
function createPeerConnection() {
  if (
    peerConnectionRef.current &&
    peerConnectionRef.current.connectionState !== "closed"
  ) {
    return peerConnectionRef.current;
  }

  const pc = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
    ],
  });

  const audioTransceiver = pc.addTransceiver("audio", {
    direction: "sendrecv",
  });

  const videoTransceiver = pc.addTransceiver("video", {
    direction: "sendrecv",
  });

  mediaSendersRef.current = {
    audio: audioTransceiver.sender,
    video: videoTransceiver.sender,
  };

  pc.onicecandidate = (event) => {
    if (event.candidate && session?.id) {
      socket.emit("webrtc-ice-candidate", {
        sessionId: session.id,
        candidate: event.candidate,
      });
    }
  };

  pc.ontrack = (event) => {
    console.log("REMOTE TRACK:", event.track.kind);

    const stream =
      remoteStreamRef.current || new MediaStream();

    remoteStreamRef.current = stream;

    if (
      !stream.getTracks().some(
        (track) => track.id === event.track.id
      )
    ) {
      stream.addTrack(event.track);
    }

    if (remoteVideoRef.current) {
  if (remoteVideoRef.current.srcObject !== stream) {
    remoteVideoRef.current.srcObject = stream;
  }

  remoteVideoRef.current.muted = false;
  remoteVideoRef.current.playsInline = true;

  void remoteVideoRef.current.play().catch((error) => {
    console.error("Remote playback error:", error);
  });
}

    if (event.track.kind === "video") {
      setRemoteVideoOn(event.track.readyState === "live");

      event.track.onended = () => setRemoteVideoOn(false);
      event.track.onmute = () => setRemoteVideoOn(false);
      event.track.onunmute = () => setRemoteVideoOn(true);
    }

    if (event.track.kind === "audio") {
      console.log("REMOTE AUDIO TRACK RECEIVED");
    }
  };

  pc.onconnectionstatechange = () => {
    console.log("WEBRTC CONNECTION:", pc.connectionState);

    switch (pc.connectionState) {
      case "connected":
        setCallStatus("Connected");
        break;
      case "connecting":
        setCallStatus("Connecting...");
        break;
      case "failed":
        setCallStatus("Connection failed. Check your network.");
        break;
      case "disconnected":
        setCallStatus("Connection interrupted");
        break;
      case "closed":
        setCallStatus("Call ended");
        break;
    }
  };

  pc.oniceconnectionstatechange = () => {
    console.log("WEBRTC ICE:", pc.iceConnectionState);
  };

  pc.onsignalingstatechange = () => {
    console.log("WEBRTC SIGNALING:", pc.signalingState);
  };

  peerConnectionRef.current = pc;

  return pc;
}


  async function flushPendingIceCandidates(
    pc: RTCPeerConnection
  ) {
    const queued = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];

    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error("Unable to add ICE candidate:", error);
      }
    }
  }

  // Only the mentor creates offers.
  const makingOfferRef = useRef(false);
const offerSentRef = useRef(false);
  async function createAndSendOffer() {
    if (
      !session?.id ||
      role !== "mentor" ||
      !localStreamRef.current
    ) {
      return;
    }

    const pc = createPeerConnection();
    console.log("MENTOR OFFER CHECK:", {
  signalingState: pc.signalingState,
  connectionState: pc.connectionState,
  transceiverCount: pc.getTransceivers().length,
});

    if (
      pc.signalingState !== "stable" ||
      makingOfferRef.current
    ) {
      return;
    }

    makingOfferRef.current = true;

    try {
      const offer = await pc.createOffer();

      if (pc.signalingState !== "stable") return;

      await pc.setLocalDescription(offer);

      socket.emit("webrtc-offer", {
        sessionId: session.id,
        offer: pc.localDescription,
      });

      setCallStatus("Calling participant...");
    } catch (error) {
      console.error("Unable to create WebRTC offer:", error);
      setMediaError("Unable to start the call. Please try again.");
    } finally {
      makingOfferRef.current = false;
    }
  }

  function stopCall() {
    localStreamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });

    localStreamRef.current = null;
    cameraStream.current = null;
    micStream.current = null;

    if (peerConnectionRef.current) {
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    mediaSendersRef.current = null;
    pendingCandidatesRef.current = [];
    makingOfferRef.current = false;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    remoteStreamRef.current = null;
    setRemoteVideoOn(false);
  }

  // Add or request one media track at a time.
  async function enableMedia(kind: "audio" | "video") {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMediaError(
        "Camera and microphone access requires HTTPS or localhost."
      );
      return;
    }

    try {
      setMediaError("");

      const existingStream = localStreamRef.current;
      const existingTrack =
        kind === "audio"
          ? existingStream?.getAudioTracks()[0]
          : existingStream?.getVideoTracks()[0];

      if (existingTrack) {
        existingTrack.enabled = true;

        if (kind === "audio") {
          setMicOn(true);
        } else {
          setCameraOn(true);
        }

        return;
      }

        
      
const newStream = await navigator.mediaDevices.getUserMedia({
  audio: kind === "audio",
  video: kind === "video",
});

const newTrack =
  kind === "audio"
    ? newStream.getAudioTracks()[0]
    : newStream.getVideoTracks()[0];

if (!newTrack) {
  throw new Error(`Unable to get ${kind} track.`);
}

const combinedStream = existingStream ?? new MediaStream();
combinedStream.addTrack(newTrack);

localStreamRef.current = combinedStream;

if (kind === "video") {
  cameraStream.current = newStream;
  setCameraOn(true);
} else {
  micStream.current = newStream;
  setMicOn(true);
}

if (videoRef.current) {
  videoRef.current.srcObject = combinedStream;
  void videoRef.current.play().catch(console.error);
}
const pc = createPeerConnection();

const sender =
  kind === "audio"
    ? mediaSendersRef.current?.audio
    : mediaSendersRef.current?.video;

if (!sender) {
  throw new Error(`${kind} sender was not created.`);
}

await sender.replaceTrack(newTrack);

console.log("MEDIA TRACK ATTACHED:", {
  role,
  kind,
  trackId: newTrack.id,
  trackState: newTrack.readyState,
  senderTrack: sender.track?.kind,
  connectionState: pc.connectionState,
  signalingState: pc.signalingState,
});

console.log(
  "TRANSCEIVER DIRECTIONS:",
  pc.getTransceivers().map((transceiver) => ({
    kind: transceiver.receiver.track.kind,
    direction: transceiver.direction,
    currentDirection: transceiver.currentDirection,
  }))
);


      setCallStarted(true);

      socket.emit("peer-media-ready", {
        sessionId: session?.id,
      });

      setCallStatus("Media ready. Connecting...");

      // Only mentor starts the offer.
      if (role === "mentor" && peerPresentRef.current) {
        await createAndSendOffer();
      }
    } catch (error) {
      console.error(`Unable to enable ${kind}:`, error);

      setMediaError(
        kind === "audio"
          ? "Unable to access the microphone. Check browser permissions."
          : "Unable to access the camera. Check browser permissions."
      );
    }
  }

  async function toggleMic() {
    const track = localStreamRef.current?.getAudioTracks()[0];

    if (!track || track.readyState === "ended") {
      await enableMedia("audio");
      return;
    }

    track.enabled = !track.enabled;
    setMicOn(track.enabled);
    setMediaError("");
  }

  async function toggleCamera() {
    const track = localStreamRef.current?.getVideoTracks()[0];

    if (!track || track.readyState === "ended") {
      await enableMedia("video");
      return;
    }

    track.enabled = !track.enabled;
    setCameraOn(track.enabled);
    setMediaError("");
  }

  // =========================
  // SOCKET.IO SIGNALING
  // =========================

  useEffect(() => {
    if (!session?.id || !userId || !role || sessionEnded) {
      return;
    }

    peerPresentRef.current = false;
    pendingCandidatesRef.current = [];

    const joinRoom = () => {
      socket.emit("join-session", session.id);
    };

    const handlePeerJoined = () => {
  peerPresentRef.current = true;

  setCallStatus("Participant joined. Waiting for media...");
};
    const handlePeerMediaReady = () => {
      peerPresentRef.current = true;

      // Student never creates an offer.
      if (role === "mentor" && localStreamRef.current) {
        void createAndSendOffer();
      } else {
        setCallStatus("Participant media ready. Waiting for connection...");
      }
    };

    const handleOffer = async (
      payload: { offer: RTCSessionDescriptionInit }
    ) => {
      if (!payload?.offer || role !== "student") return;

      peerPresentRef.current = true;

      const pc = createPeerConnection();

      try {
        await pc.setRemoteDescription(
          new RTCSessionDescription(payload.offer)
        );
        // Attach student's local tracks to the negotiated transceivers.
const transceivers = pc.getTransceivers();

const audioTransceiver = transceivers.find(
  (t) => t.mid !== null && t.receiver.track.kind === "audio"
);

const videoTransceiver = transceivers.find(
  (t) => t.mid !== null && t.receiver.track.kind === "video"
);

const localAudioTrack = localStreamRef.current?.getAudioTracks()[0] ?? null;
const localVideoTrack = localStreamRef.current?.getVideoTracks()[0] ?? null;

// Remove tracks from the earlier, unassociated transceivers.
await mediaSendersRef.current?.audio?.replaceTrack(null);
await mediaSendersRef.current?.video?.replaceTrack(null);

// Attach tracks to the transceivers used by the remote offer.
if (audioTransceiver) {
  await audioTransceiver.sender.replaceTrack(localAudioTrack);
  audioTransceiver.direction = localAudioTrack ? "sendrecv" : "recvonly";
}

if (videoTransceiver) {
  await videoTransceiver.sender.replaceTrack(localVideoTrack);
  videoTransceiver.direction = localVideoTrack ? "sendrecv" : "recvonly";
}

// Keep sender references pointing to the negotiated transceivers.
mediaSendersRef.current = {
 audio: audioTransceiver?.sender ?? null,
video: videoTransceiver?.sender ?? null,
};

console.log("STUDENT NEGOTIATED TRACKS:", {
  audio: audioTransceiver?.sender.track?.readyState,
  video: videoTransceiver?.sender.track?.readyState,
});

        await flushPendingIceCandidates(pc);

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        console.log(
  "STUDENT FINAL NEGOTIATION:",
  pc.getTransceivers().map((t) => ({
    kind: t.receiver.track.kind,
    direction: t.direction,
    currentDirection: t.currentDirection,
    senderTrack: t.sender.track?.kind,
    senderTrackState: t.sender.track?.readyState,
  }))
);

        socket.emit("webrtc-answer", {
          sessionId: session.id,
          answer: pc.localDescription,
        });

        setCallStatus("Answer sent. Connecting...");
      } catch (error) {
        console.error("Unable to answer WebRTC offer:", error);
        setMediaError("Unable to connect to the other participant.");
      }
    };

    const handleAnswer = async (
      payload: { answer: RTCSessionDescriptionInit }
    ) => {
      if (!payload?.answer || role !== "mentor") return;

      const pc = peerConnectionRef.current;
      if (!pc) return;

      try {
        await pc.setRemoteDescription(
          new RTCSessionDescription(payload.answer)
        );
        console.log(
  "MENTOR FINAL NEGOTIATION:",
  pc.getTransceivers().map((t) => ({
    kind: t.receiver.track.kind,
    direction: t.direction,
    currentDirection: t.currentDirection,
    senderTrack: t.sender.track?.kind,
  }))
);

        await flushPendingIceCandidates(pc);
      } catch (error) {
        console.error("Unable to apply WebRTC answer:", error);
        setMediaError("Unable to complete the call connection.");
      }
    };

    const handleIceCandidate = async (
      payload: { candidate: RTCIceCandidateInit }
    ) => {
      if (!payload?.candidate) return;

      const pc = peerConnectionRef.current;

      if (!pc || !pc.remoteDescription) {
        pendingCandidatesRef.current.push(payload.candidate);
        return;
      }

      try {
        await pc.addIceCandidate(
          new RTCIceCandidate(payload.candidate)
        );
      } catch (error) {
        console.error("Unable to add ICE candidate:", error);
      }
    };

    socket.on("connect", joinRoom);
    socket.on("peer-joined", handlePeerJoined);
    socket.on("peer-media-ready", handlePeerMediaReady);
    socket.on("webrtc-offer", handleOffer);
    socket.on("webrtc-answer", handleAnswer);
    socket.on("webrtc-ice-candidate", handleIceCandidate);

    socket.connect();

    if (socket.connected) {
      joinRoom();
    }

    return () => {
      socket.off("connect", joinRoom);
      socket.off("peer-joined", handlePeerJoined);
      socket.off("peer-media-ready", handlePeerMediaReady);
      socket.off("webrtc-offer", handleOffer);
      socket.off("webrtc-answer", handleAnswer);
      socket.off("webrtc-ice-candidate", handleIceCandidate);

      socket.disconnect();
      stopCall();
    };
  }, [session?.id, userId, role, sessionEnded]);

  // Stop media when the session ends.
  useEffect(() => {
    if (!sessionEnded) return;

    stopCall();
    setCameraOn(false);
    setMicOn(false);
    setCallStarted(false);
    setCallStatus("Session ended");
  }, [sessionEnded]);


async function runCode() {
  const languageIds: Record<string, number> = {
  javascript: 63,
  typescript: 74,
  python: 71,
  java: 62,
  c: 50,
  cpp: 54,
  csharp: 51,

};
  const languageId = languageIds[language];

  if (!languageId) {
    void publishOutput("Unsupported programming language.");
    return;
  }

  if (!code.trim()) {
    void publishOutput("Please enter some code before running.");
    return;
  }

  void publishOutput("Executing code...");

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/execute`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
  source_code: code,
  language_id: languageId,
  stdin: programInput,
}),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      void publishOutput(
        result.message || "Code execution failed."
      );
      return;
    }

    const output = [
  result.output,
  result.error,
]
  .filter(Boolean)
  .join("\n");

void publishOutput(output || "Program executed without output.");
  } catch (error) {
    console.error("Code execution error:", error);

    void publishOutput(
      "Unable to connect to the code execution server. Please check your backend."
    );
  }
}


  async function sendMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || !session || !userId || sendingMessage) return;

    setSendingMessage(true);
    setChatError("");

    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          session_id: session.id,
          sender_id: userId,
          content: trimmedMessage,
        })
        .select("id, sender_id, content, created_at")
        .single();

      if (error) throw error;

      if (data) {
        const newMessage: Message = {
          id: String(data.id),
          senderId: data.sender_id,
          sender: fullName,
          text: data.content,
          time: new Date(data.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          createdAt: data.created_at,
        };

        setMessages((previous) => {
          const withoutDuplicate = previous.filter(
            (item) => item.id !== newMessage.id
          );

          return [...withoutDuplicate, newMessage].sort(
            (a, b) =>
              new Date(a.createdAt).getTime() -
              new Date(b.createdAt).getTime()
          );
        });
      }

      setMessage("");
    } catch (error) {
      setChatError(
        error instanceof Error ? error.message : "Unable to send message."
      );
    } finally {
      setSendingMessage(false);
    }
  }

  function leaveSession() {
  stopCall();
  socket.disconnect();
  window.location.replace("/dashboard");
}

  async function endSession() {
    if (!session || role !== "mentor") return;

    const confirmed = window.confirm(
      "Are you sure you want to end this session? The student will no longer be able to continue."
    );

    if (!confirmed) return;

    setEnding(true);
    setActionError("");

    try {
      const { error } = await supabase.rpc("end_mentor_session", {
        p_session_id: session.id,
      });

      if (error) throw error;

      stopCall();
      socket.disconnect();
      router.replace("/dashboard/sessions");
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to end the session."
      );

      setEnding(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-950 text-white">
        Checking session access...
      </main>
    );
  }

  if (sessionEnded) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-950 p-6 text-white">
        <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-8 text-center shadow-lg">
          <h1 className="mb-3 text-2xl font-bold text-red-400">
            Session Ended
          </h1>

          <p className="mb-6 text-slate-300">
            Your mentor has ended this session.
          </p>

          <button
            onClick={() => router.replace("/dashboard/sessions")}
            className="rounded-lg bg-teal-600 px-5 py-2 font-semibold hover:bg-teal-700"
          >
            Back to Sessions
          </button>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-white">
        <p className="text-center text-red-400">
          {actionError || "Unable to open this session."}
        </p>

        <button
          onClick={() => router.replace("/dashboard/sessions")}
          className="rounded-lg bg-teal-600 px-5 py-2 hover:bg-teal-700"
        >
          Back to Session Management
        </button>
      </main>
    );
  }

  return (
    <main className="relative min-h-dvh overflow-x-hidden bg-slate-950 p-3 text-white lg:h-dvh lg:min-h-0 lg:overflow-hidden">
     <SessionNotifications
  role={role}
  notifications={notifications}
/>

      <div className="mx-auto flex min-h-dvh w-full max-w-[1800px] flex-col lg:h-full lg:min-h-0 lg:overflow-hidden">
        <SessionHeader
  role={role}
  onDashboard={() => router.push("/dashboard")}
/>

        <SessionAlerts
  mediaError={mediaError}
  actionError={actionError}
/>

        {/* MAIN DESKTOP LAYOUT */}
<div className="grid min-h-0 min-w-0 flex-1 gap-3 overflow-hidden lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
          {/* LEFT: CODE EDITOR + OUTPUT */}
<section className="grid min-h-0 min-w-0 gap-3 lg:grid-rows-[minmax(0,65fr)_minmax(0,35fr)] lg:overflow-hidden">
            {/* Code Editor */}
            <CodeEditor
  editingNames={editingNames}
  language={language}
  changeLanguage={changeLanguage}
  runCode={runCode}
  code={code}
  handleCodeChange={handleCodeChange}
  codeSyncReady={codeSyncReady}
  codeSyncError={codeSyncError}
/>

            {/* Output */}
<CodeOutput output={output} />
          </section>

          {/* RIGHT: CHAT + VIDEO */}
<section className="grid min-h-0 min-w-0 gap-3 lg:grid-rows-[minmax(0,60fr)_minmax(0,40fr)] lg:overflow-hidden">           
   {/* CHAT - TOP RIGHT */}
            {/* CHAT - TOP RIGHT */}
<ChatPanel
  messages={messages}
  userId={userId}
  chatEndRef={chatEndRef}
  chatError={chatError}
  message={message}
  onMessageChange={setMessage}
  sendingMessage={sendingMessage}
  onSendMessage={sendMessage}
/>

            {/* VIDEO CALL - BOTTOM RIGHT */}
            <div className="flex min-h-[280px] min-w-0 flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 p-3 shadow-lg lg:min-h-0">
              
{/* TWO VIDEO TILES */}
              <VideoPanel
  remoteVideoRef={remoteVideoRef}
  videoRef={videoRef}
  remoteVideoOn={remoteVideoOn}
  cameraOn={cameraOn}
  role={role}
  fullName={fullName}
  micOn={micOn}
  mediaError={mediaError}
/>
              
              

{/* VIDEO CONTROLS */}
<SessionControls
  toggleMic={toggleMic}
  toggleCamera={toggleCamera}
  micOn={micOn}
  cameraOn={cameraOn}
  sessionEnded={sessionEnded}
  role={role}
  endSession={endSession}
  leaveSession={leaveSession}
  ending={ending}
/>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function SessionRoom() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-slate-950 text-white">
          Loading session...
        </main>
      }
    >
      <SessionRoomContent />
    </Suspense>
  );
}
