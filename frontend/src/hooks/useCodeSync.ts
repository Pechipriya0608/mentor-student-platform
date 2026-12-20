import { useEffect, useRef } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type CodeSnapshotRow = {
  session_id: string;
  code: string;
  language: string;
  updated_by: string;
  updated_at: string;
};

type UseCodeSyncProps = {
  supabase: SupabaseClient;
sessionId: string | null;  userId: string;
  sessionEnded: boolean;
  code: string;
  language: string;
  codeSyncReady: boolean;
  setCode: (value: string) => void;
  setLanguage: (value: string) => void;
  setCodeSyncReady: (value: boolean) => void;
  setCodeSyncError: (value: string) => void;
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

export function useCodeSync({
  supabase,
  sessionId,
  userId,
  sessionEnded,
  code,
  language,
  codeSyncReady,
  setCode,
  setLanguage,
  setCodeSyncReady,
  setCodeSyncError,
}: UseCodeSyncProps) {
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const remoteSnapshotRef = useRef<{
    code: string;
    language: string;
  } | null>(null);

  // Shared code snapshot subscription
  useEffect(() => {
    if (!sessionId || !userId || sessionEnded) return;

    let active = true;
    let receivedRemoteChange = false;

    setCodeSyncReady(false);
    setCodeSyncError("");

    const channel = supabase
      .channel(`code-sync:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "code_snapshots",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          if (!active || payload.eventType === "DELETE") return;

          const row = payload.new as CodeSnapshotRow;

          if (!row?.code || !row?.language || row.updated_by === userId) {
            return;
          }

          receivedRemoteChange = true;

          if (saveTimerRef.current) {
            clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
          }

          const snapshot = {
            code: row.code,
            language: row.language,
          };

          remoteSnapshotRef.current = snapshot;
          setCode(snapshot.code);

          if (starterCode[snapshot.language]) {
            setLanguage(snapshot.language);
          }

          setCodeSyncError("");
        }
      )
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED" || !active) return;

        const { data, error } = await supabase
          .from("code_snapshots")
          .select("session_id, code, language, updated_by, updated_at")
          .eq("session_id", sessionId)
          .maybeSingle();

        if (!active) return;

        if (error) {
          setCodeSyncError(
            "Unable to load shared code. Check code_snapshots SELECT policy."
          );
          return;
        }

        if (!receivedRemoteChange) {
          const snapshot = {
            code: data?.code ?? starterCode.javascript,
            language: data?.language ?? "javascript",
          };

          remoteSnapshotRef.current = snapshot;
          setCode(snapshot.code);

          if (starterCode[snapshot.language]) {
            setLanguage(snapshot.language);
          }
        }

        setCodeSyncReady(true);
      });

    return () => {
      active = false;

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      void supabase.removeChannel(channel);
    };
  }, [
    sessionId,
    userId,
    sessionEnded,
    supabase,
    setCode,
    setLanguage,
    setCodeSyncReady,
    setCodeSyncError,
  ]);

  // Save shared code with debounce
  useEffect(() => {
    if (!sessionId || !userId || !codeSyncReady || sessionEnded) return;

    const remoteSnapshot = remoteSnapshotRef.current;

    if (
      remoteSnapshot &&
      remoteSnapshot.code === code &&
      remoteSnapshot.language === language
    ) {
      remoteSnapshotRef.current = null;
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      const { error } = await supabase.from("code_snapshots").upsert(
        {
          session_id: sessionId,
          code,
          language,
          updated_by: userId,
        },
        { onConflict: "session_id" }
      );

      saveTimerRef.current = null;

      if (error) {
        setCodeSyncError(
          "Unable to save shared code. Check code_snapshots INSERT/UPDATE policies."
        );
        return;
      }

      remoteSnapshotRef.current = { code, language };
      setCodeSyncError("");
    }, 500);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [
    code,
    language,
    sessionId,
    userId,
    codeSyncReady,
    sessionEnded,
    supabase,
    setCodeSyncError,
  ]);
}