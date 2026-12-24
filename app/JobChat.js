"use client";

import { useState } from "react";

export default function JobChat({ jobId, email, onEmail }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/jobs/${jobId}/chat`;

  async function send(e) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    const history = [...messages, { role: "user", text }];
    setMessages(history);
    setText("");
    setBusy(true);
    setError("");
    const res = await fetch(url, { method: "POST", body: JSON.stringify({ messages: history, email }) });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) return setError(body.error);
    setMessages([...history, { role: "model", text: body.reply, email: body.email }]);
  }

  async function useDraft(draft) {
    const res = await fetch(url, { method: "PUT", body: JSON.stringify({ email: draft }) });
    if (!res.ok) return setError("Couldn't save the draft.");
    onEmail(draft);
  }

  const button = "rounded-lg bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-40";

  return (
    <div className="fixed bottom-4 right-4 z-10 flex flex-col items-end gap-2">
      {open && (
        <section aria-label="Job assistant" className="flex h-[70vh] w-[calc(100vw-2rem)] max-w-sm flex-col rounded-xl border border-slate-300 bg-white shadow-xl">
          <h2 className="border-b border-slate-200 px-4 py-3 font-semibold">Ask about this job</h2>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {!messages.length && <p className="text-slate-500">Try “Explain the gaps”, “What does this company do?” or “Make the email shorter”.</p>}
            {messages.map((m, i) => (
              <div key={i} className={`whitespace-pre-wrap rounded-lg p-3 ${m.role === "user" ? "ml-8 bg-blue-50" : "mr-8 bg-slate-100"}`}>
                {m.text}
                {m.email && (
                  <div className="mt-2 rounded-md border border-slate-300 bg-white p-2">
                    {m.email}
                    <button onClick={() => useDraft(m.email)} className={`${button} mt-2 block`}>
                      {m.email === email ? "Saved to Email tab" : "Use this draft"}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {busy && <p className="text-slate-500">Thinking…</p>}
            {error && <p role="alert" className="text-red-700">{error}</p>}
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-3">
            <input aria-label="Your question" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2" />
            <button disabled={busy} className={button}>Send</button>
          </form>
        </section>
      )}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className={`${button} rounded-full shadow-lg`}>
        {open ? "Close" : "💬 Ask AI"}
      </button>
    </div>
  );
}