
import { useCallback, useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type UseOutputSyncProps = {
  supabase: SupabaseClient;
  sessionId: string | null;
  userId: string;
  sessionEnded: boolean;
  setOutput: (value: string) => void;
};

export function useOutputSync({
  supabase,
  sessionId,
  userId,
  sessionEnded,
  setOutput,
}: UseOutputSyncProps) {
  // Receive output updates from the other participant
  useEffect(() => {
    if (!sessionId || !userId || sessionEnded) return;

    let active = true;

    const channel = supabase
      .channel(`output-sync:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "session_outputs",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          if (!active || payload.eventType === "DELETE") return;

          const row = payload.new as {
            output: string;
            updated_by: string;
          };

          if (row.updated_by === userId) return;

          setOutput(row.output);
        }
      )
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED" || !active) return;

        const { data, error } = await supabase
          .from("session_outputs")
          .select("output")
          .eq("session_id", sessionId)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.error("Unable to load shared output:", error);
          return;
        }

        if (data) {
          setOutput(data.output);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, sessionId, userId, sessionEnded, setOutput]);

  // Publish output to both participants
  const publishOutput = useCallback(
    async (value: string) => {
      setOutput(value);

      if (!sessionId || !userId || sessionEnded) return;

      const { error } = await supabase
        .from("session_outputs")
        .upsert(
          {
            session_id: sessionId,
            output: value,
            updated_by: userId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "session_id" }
        );

      if (error) {
        console.error("Unable to share output:", error);
      }
    },
    [supabase, sessionId, userId, sessionEnded, setOutput]
  );

  return { publishOutput };
}
