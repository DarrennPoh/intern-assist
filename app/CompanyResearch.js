"use client";

import { useState } from "react";

export default function Research({ jobId, saved, onDone }) {
  const [research, setResearch] = useState(saved);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const website = new FormData(e.target).get("website");
    setLoading(true);
    setError("");
    const res = await fetch(`/api/jobs/${jobId}/research`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ website }),
    });
    const body = await res.json();
    setLoading(false);
    if (!res.ok) return setError(body.error);
    setResearch(body);
    onDone(body);
  }

  return (
    <section className="space-y-2">
      <h3 className="font-semibold">Company research</h3>
      {research && (
        <>
          <p className="whitespace-pre-wrap">{research.summary}</p>
          <ul className="text-sm">
            {research.sources.map((url) => (
              <li key={url}><a href={url} target="_blank" rel="noreferrer" className="break-all text-blue-700 underline">{url}</a></li>
            ))}
          </ul>
        </>
      )}
      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <input name="website" type="url" required placeholder="Company website, https://..."
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white p-3" />
        <button disabled={loading} className="rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white disabled:opacity-40">
          {loading ? "Researching…" : research ? "Research again" : "Research company"}
        </button>
      </form>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </section>
  );
}