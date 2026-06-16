"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface BridgeStatus {
  status: "connected" | "disconnected" | "loading";
  copilot: string;
  chatgpt: string;
  model: string;
  timestamp: string;
}

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`inline-block w-2.5 h-2.5 rounded-full ${
        ok ? "bg-emerald-400 shadow-[0_0_6px_#34d399]" : "bg-red-400"
      }`}
    />
  );
}

export default function Dashboard() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatus>({
    status: "loading",
    copilot: "active",
    chatgpt: "loading",
    model: "gpt-4o",
    timestamp: "",
  });
  const [refreshTick, setRefreshTick] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const triggerRefresh = useCallback(() => setRefreshTick((t) => t + 1), []);

  // Poll status every 30 s
  useEffect(() => {
    const id = setInterval(triggerRefresh, 30_000);
    return () => clearInterval(id);
  }, [triggerRefresh]);

  // Fetch status whenever the tick changes (including on mount)
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((data: BridgeStatus) => setBridgeStatus(data))
      .catch(() =>
        setBridgeStatus((s) => ({
          ...s,
          status: "disconnected",
          chatgpt: "disconnected",
        }))
      );
  }, [refreshTick]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text || streaming) return;

      const next: Message[] = [...messages, { role: "user", content: text }];
      setMessages(next);
      setInput("");
      setStreaming(true);
      abortRef.current = new AbortController();
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next }),
          signal: abortRef.current.signal,
        });

        if (!res.ok || !res.body) {
          setMessages([
            ...next,
            { role: "assistant", content: "⚠️ Error connecting to ChatGPT." },
          ]);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let full = "";
        // Seed the assistant bubble once before streaming
        setMessages([...next, { role: "assistant", content: "" }]);

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          full += decoder.decode(value, { stream: true });
          // Batch DOM updates via rAF to avoid a re-render on every chunk
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => {
              setMessages([...next, { role: "assistant", content: full }]);
              resolve();
            })
          );
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== "AbortError") {
          setMessages([
            ...next,
            { role: "assistant", content: "⚠️ Request failed." },
          ]);
        }
      } finally {
        setStreaming(false);
      }
    },
    [input, messages, streaming]
  );

  const connected = bridgeStatus.status === "connected";

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-black/40 backdrop-blur shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-base font-semibold tracking-tight font-mono">
            Copilot <span className="text-emerald-400">↔</span> ChatGPT
          </span>
          <span className="text-xs text-white/30 hidden sm:inline">
            Operational Dashboard
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-white/50">
          <span className="flex items-center gap-1.5">
            <StatusDot ok={true} />
            Copilot
          </span>
          <span className="text-white/20">|</span>
          <span className="flex items-center gap-1.5">
            <StatusDot ok={connected} />
            ChatGPT
          </span>
          {bridgeStatus.model && (
            <>
              <span className="text-white/20">|</span>
              <span className="font-mono">{bridgeStatus.model}</span>
            </>
          )}
          <button
            onClick={triggerRefresh}
            title="Refresh status"
            className="ml-1 opacity-40 hover:opacity-100 transition-opacity"
          >
            ↺
          </button>
        </div>
      </header>

      {/* Disconnected banner */}
      {bridgeStatus.status === "disconnected" && (
        <div className="text-center py-1.5 text-xs bg-red-500/20 text-red-300 border-b border-red-500/30 shrink-0">
          ChatGPT unreachable — set{" "}
          <code className="font-mono">OPENAI_API_KEY</code> in your environment
        </div>
      )}

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-white/20 select-none">
            <p className="text-5xl">⚡</p>
            <p className="text-sm">Send a message to start collaborating</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === "user"
                  ? "bg-emerald-700 text-white rounded-br-sm"
                  : "bg-white/10 text-zinc-100 rounded-bl-sm font-mono"
              }`}
            >
              {m.content}
              {m.role === "assistant" &&
                streaming &&
                i === messages.length - 1 && (
                  <span className="ml-0.5 animate-pulse">▍</span>
                )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <form
        onSubmit={sendMessage}
        className="flex items-end gap-2 px-4 py-4 border-t border-white/10 bg-black/20 shrink-0"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage(e as unknown as React.FormEvent);
            }
          }}
          placeholder="Ask anything… Shift+Enter for new line"
          rows={1}
          disabled={streaming}
          className="flex-1 resize-none rounded-xl bg-white/10 px-4 py-2.5 text-sm outline-none focus:ring-1 focus:ring-emerald-500 placeholder:text-white/30 disabled:opacity-50 max-h-40 overflow-y-auto"
        />
        {streaming ? (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="px-4 py-2.5 rounded-xl text-sm bg-red-600 hover:bg-red-500 text-white transition-colors shrink-0"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-4 py-2.5 rounded-xl text-sm bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 text-white transition-colors shrink-0"
          >
            Send
          </button>
        )}
      </form>
    </div>
  );
}
