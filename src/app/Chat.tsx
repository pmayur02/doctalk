"use client";
import { useState, type FormEvent } from "react";
import { readEvents, type ChatEvent } from "@/lib/ndjson";

type Source = Extract<ChatEvent, { type: "sources" }>["sources"][number];
type Message = { role: "user" | "assistant"; content: string; sources?: Source[] };

export function Chat({ documentId }: { documentId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Replace the last message with an updated copy (never mutate state in place).
  const updateLast = (fn: (m: Message) => Message) =>
    setMessages((prev) => [...prev.slice(0, -1), fn(prev[prev.length - 1])]);

  async function ask(e: FormEvent) {
    e.preventDefault(); // stop the browser from reloading the page on submit
    const question = input.trim();
    if (!question || loading) return;

    setInput("");
    setLoading(true);
    setMessages((prev) => [
      ...prev,
      { role: "user", content: question },
      { role: "assistant", content: "" },
    ]);

    try {
        debugger;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, question }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        updateLast((m) => ({ ...m, content: data.error ?? "Something went wrong." }));
        return;
      }
      for await (const event of readEvents(res)) {
        if (event.type === "sources") updateLast((m) => ({ ...m, sources: event.sources }));
        if (event.type === "delta") updateLast((m) => ({ ...m, content: m.content + event.text }));
        if (event.type === "error")
          updateLast((m) => ({ ...m, content: m.content + `\n\n⚠️ ${event.message}` }));
      }
    } catch {
      updateLast((m) => ({ ...m, content: "Network error. Please try again." }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[75vh] flex-col rounded-xl border">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            {/* Rendered as text, never HTML: React escapes it, so PDF content can't inject scripts */}
            <div
              className={`inline-block max-w-[80%] whitespace-pre-wrap rounded-lg px-4 py-2 ${
                m.role === "user" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
              }`}
            >
              {m.content || (loading && i === messages.length - 1 ? "Thinking…" : "")}
            </div>
            {m.sources && m.sources.length > 0 && (
              <div className="mt-1 text-xs text-gray-500">
                Sources: {m.sources.map((s) => `[${s.n}] p.${s.page}`).join(" · ")}
              </div>
            )}
          </div>
        ))}
      </div>
      <form onSubmit={ask} className="flex gap-2 border-t p-3">
        <input
          className="flex-1 rounded-lg border px-3 py-2"
          placeholder="Ask something about your PDF…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={1000}
        />
        <button
          className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          disabled={loading}
        >
          Ask
        </button>
      </form>
    </div>
  );
}
