
import type { FormEvent, RefObject } from "react";

type ChatMessage = {
  id: string;
  senderId: string;
  sender: string;
  text: string;
  time: string;
};

type ChatPanelProps = {
  messages: ChatMessage[];
  userId: string;
  chatEndRef: RefObject<HTMLDivElement | null>;
  chatError: string;
  message: string;
  onMessageChange: (value: string) => void;
  sendingMessage: boolean;
  onSendMessage: (e: FormEvent<HTMLFormElement>) => void;
};

export default function ChatPanel({
  messages,
  userId,
  chatEndRef,
  chatError,
  message,
  onMessageChange,
  sendingMessage,
  onSendMessage,
}: ChatPanelProps) {
  return (
    <div className="flex min-h-[300px] min-w-0 flex-col rounded-xl border border-slate-800 bg-slate-900 p-3 lg:min-h-0">
      <div className="mb-3 flex shrink-0 items-center justify-between">
        <h2 className="font-semibold">Messages</h2>
        <span className="text-xs text-slate-400">
          {messages.length} messages
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto rounded-lg bg-slate-950 p-3">
        {messages.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-center text-sm text-slate-500">
            No messages yet. Start your conversation!
          </div>
        ) : (
          messages.map((item) => {
            const isMine = item.senderId === userId;

            return (
              <div
                key={item.id}
                className={`flex w-full shrink-0 flex-col ${
                  isMine ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`w-fit min-w-0 max-w-[85%] rounded-xl px-3 py-2 ${
                    isMine
                      ? "rounded-br-sm bg-teal-700"
                      : "rounded-bl-sm bg-slate-700"
                  }`}
                >
                  <p className="mb-1 text-xs font-semibold text-teal-100">
                    {isMine ? "You" : item.sender}
                  </p>

                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-white [overflow-wrap:anywhere]">
                    {item.text}
                  </p>
                </div>

                <p className="mt-1 px-1 text-[11px] text-slate-400">
                  {item.time}
                </p>
              </div>
            );
          })
        )}

        <div ref={chatEndRef} className="h-px w-full shrink-0" />
      </div>

      {chatError && (
        <p className="mt-2 shrink-0 text-xs text-red-400">
          {chatError}
        </p>
      )}

      <form onSubmit={onSendMessage} className="mt-3 flex shrink-0 gap-2">
        <input
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          placeholder="Type your message..."
          maxLength={2000}
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm outline-none focus:border-teal-500"
        />

        <button
          type="submit"
          disabled={!message.trim() || sendingMessage}
          className="shrink-0 rounded-lg bg-teal-600 px-4 text-white hover:bg-teal-700 disabled:opacity-40"
        >
          {sendingMessage ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}
