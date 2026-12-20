
import { useEffect, useRef } from "react";
import type { SupabaseClient, RealtimeChannel } from "@supabase/supabase-js";

export type SessionPresence = {
  user_id: string;
  full_name: string;
  role: string;
  is_editing?: boolean;
};

type UseSessionPresenceProps = {
  supabase: SupabaseClient;
  sessionId: string | null;
  userId: string;
  fullName: string;
  role: string;
  sessionEnded: boolean;
  showTemporaryNotification: (message: string) => void;
  setEditingNames: (names: string[]) => void;
};

export function useSessionPresence({
  supabase,
  sessionId,
  userId,
  fullName,
  role,
  sessionEnded,
  showTemporaryNotification,
  setEditingNames,
}: UseSessionPresenceProps) {
  const editingChannelRef = useRef<RealtimeChannel | null>(null);
  const editingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Session Presence
  useEffect(() => {
    if (!sessionId || !userId || !role || sessionEnded) return;

    const channel = supabase.channel(`session-presence:${sessionId}`, {
      config: { presence: { key: userId } },
    });

    channel
      .on("presence", { event: "join" }, ({ key, newPresences }) => {
        if (key === userId || role !== "mentor") return;

        const student = newPresences.find(
(presence) => (presence as unknown as SessionPresence).role === "student"        ) as SessionPresence | undefined;

        if (student) {
          showTemporaryNotification(
            `${student.full_name || "Student"} joined the session.`
          );
        }
      })
      .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
        if (key === userId || role !== "mentor") return;

        const student = leftPresences.find(
(presence) => (presence as unknown as SessionPresence).role === "student"        ) as SessionPresence | undefined;

        if (student) {
          showTemporaryNotification(
            `${student.full_name || "Student"} left the session.`
          );
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: userId,
            full_name: fullName,
            role,
          });
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sessionId, userId, fullName, role, sessionEnded, supabase, showTemporaryNotification]);

  // Editor Presence
  useEffect(() => {
    if (!sessionId || !userId || !role || !fullName || sessionEnded) return;

    let active = true;

    const channel = supabase.channel(`code-editing:${sessionId}`, {
      config: { presence: { key: userId } },
    });

    editingChannelRef.current = channel;

    const updateEditingNames = () => {
      if (!active) return;

      const state = channel.presenceState<SessionPresence>();
      const participants = Object.values(state).flat();

      const names = Array.from(
        new Set(
          participants
            .filter((participant) => participant.is_editing)
            .map((participant) => participant.full_name || "Participant")
        )
      );

      setEditingNames(names);
    };

    channel
      .on("presence", { event: "sync" }, updateEditingNames)
      .on("presence", { event: "join" }, updateEditingNames)
      .on("presence", { event: "leave" }, updateEditingNames)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && active) {
          await channel.track({
            user_id: userId,
            full_name: fullName,
            role,
            is_editing: false,
          });

          updateEditingNames();
        }
      });

    return () => {
      active = false;

      if (editingTimerRef.current) {
        clearTimeout(editingTimerRef.current);
        editingTimerRef.current = null;
      }

      editingChannelRef.current = null;
      void supabase.removeChannel(channel);
      setEditingNames([]);
    };
  }, [sessionId, userId, fullName, role, sessionEnded, supabase, setEditingNames]);

  function handleCodeChange(value: string, setCode: (value: string) => void) {
    setCode(value);

    const channel = editingChannelRef.current;
    if (!channel || !userId || !fullName || !role) return;

    void channel.track({
      user_id: userId,
      full_name: fullName,
      role,
      is_editing: true,
    });

    if (editingTimerRef.current) clearTimeout(editingTimerRef.current);

    editingTimerRef.current = setTimeout(() => {
      void channel.track({
        user_id: userId,
        full_name: fullName,
        role,
        is_editing: false,
      });

      editingTimerRef.current = null;
    }, 1800);
  }

  return { handleCodeChange };
}
