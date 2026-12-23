"use client";

import { useState } from "react";
import { Bricolage_Grotesque } from "next/font/google";

const font = Bricolage_Grotesque({ subsets: ["latin"] });

function Checklist({ title, met, missing }) {
  const items = [
    ...met.map((text) => ({ text, ok: true })),
    ...missing.map((text) => ({ text, ok: false })),
  ];

  return (
    <section>
      <h2 className="text-lg font-semibold">
        {title}: {met.length} of {items.length} met
      </h2>
      <ul className="mt-3 divide-y divide-slate-200">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 py-2">
            <span
              className={`h-fit w-16 shrink-0 rounded px-2 py-0.5 text-center text-sm ${
                item.ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
              }`}
            >
              {item.ok ? "Met" : "Gap"}
            </span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  const [jobPost, setJobPost] = useState("");
  const [data, setData] = useState(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleAnalyse() {
    setLoading(true);
    setError("");
    setData(null);
    setCopied(false);
    try {
      const res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobPost }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setData(body);
      setEmail(body.email);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(email);
    setCopied(true);
  }

  const box =
    "w-full rounded-lg border border-slate-300 bg-white p-4 focus:outline-2 focus:outline-blue-700";
  const button =
    "rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-40";

  return (
    <main className={`${font.className} min-h-screen bg-slate-50 text-slate-900`}>
      <div className="mx-auto max-w-2xl space-y-8 px-5 py-12">
        <header>
          <h1 className="text-4xl font-bold tracking-tight">Do you fit this role?</h1>
          <p className="mt-2 text-slate-600">
            Paste a job post to see what you meet, what you’re missing and a draft email.
          </p>
        </header>

        <div className="space-y-3">
          <textarea
            aria-label="Job post"
            className={`${box} h-56`}
            placeholder="Paste the job post here"
            value={jobPost}
            onChange={(e) => setJobPost(e.target.value)}
          />
          <button className={button} onClick={handleAnalyse} disabled={loading || !jobPost.trim()}>
            {loading ? "Analysing…" : "Analyse job post"}
          </button>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </div>

        {data && (
          <div className="space-y-8">
            <div>
              <p className="text-2xl font-semibold">{data.job.role}</p>
              <p className="text-slate-600">{data.job.company}</p>
              {data.job.eligibility.length > 0 && (
                <p className="mt-2">Check you’re eligible: {data.job.eligibility.join("; ")}</p>
              )}
            </div>

            <Checklist
              title="Must-haves"
              met={data.match.mustHaveMatched}
              missing={data.match.mustHaveMissing}
            />
            <Checklist
              title="Nice-to-haves"
              met={data.match.niceToHaveMatched}
              missing={data.match.niceToHaveMissing}
            />

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Draft email</h2>
              <textarea
                aria-label="Draft email"
                className={`${box} h-72`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setCopied(false);
                }}
              />
              <button className={button} onClick={handleCopy}>
                {copied ? "Copied" : "Copy email"}
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}