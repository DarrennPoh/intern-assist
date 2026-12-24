"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CompanyResearch from "./CompanyResearch";

function Checklist({ title, met, missing }) {
  return (
    <section>
      <h3 className="font-semibold">{title}: {met.length} of {met.length + missing.length} met</h3>
      <ul className="mt-2 divide-y divide-slate-200">
        {met.map((t) => <li key={t} className="py-2"><b className="mr-3 text-emerald-700">Met</b>{t}</li>)}
        {missing.map((t) => <li key={t} className="py-2"><b className="mr-3 text-amber-700">Gap</b>{t}</li>)}
      </ul>
    </section>
  );
}

export default function Home() {
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [selected, setSelected] = useState(null); // null shows the new job form
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const [j, r] = await Promise.all([fetch("/api/jobs"), fetch("/api/resumes")]);
      if (j.status === 401) return (window.location.href = "/login");
      setJobs(await j.json());
      setResumes(await r.json());
    }
    load();
  }, []);

  async function addJob(e) {
    e.preventDefault();
    const form = e.target;
    setLoading(true);
    setError("");
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const body = await res.json();
    setLoading(false);
    if (!res.ok) return setError(body.error);
    setJobs([body, ...jobs]);
    setSelected(body.id);
    form.reset();
  }

  async function remove(id) {
    if (!window.confirm("Delete this job?")) return;
    const res = await fetch(`/api/jobs/${id}`, { method: "DELETE" });
    if (!res.ok) return setError("Could not delete the job.");
    setJobs(jobs.filter((j) => j.id !== id));
    setSelected(null);
  }

  async function rename(job) {
    const title = window.prompt("Job title", job.title ?? "");
    if (!title?.trim()) return;
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) return setError("Could not rename the job.");
    const body = await res.json();
    setJobs((list) => list.map((j) => (j.id === job.id ? { ...j, title: body.title } : j)));
  }

  async function generateEmail(id) {
    setLoading(true);
    setError("");
    const res = await fetch(`/api/jobs/${id}/email`, { method: "POST" });
    const body = await res.json();
    setLoading(false);
    if (!res.ok) return setError(body.error);
    setJobs((list) => list.map((j) => (j.id === id ? body : j)));
  }

  const job = jobs.find((j) => j.id === selected);
  const a = job?.analysis;
  const box = "w-full rounded-lg border border-slate-300 bg-white p-3";
  const tab = (on) =>
    `rounded-full border px-4 py-1.5 ${on ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white"}`;

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Your jobs</h1>
          <Link href="/resumes" className="text-blue-700 underline">Resumes</Link>
        </header>

        <nav className="flex flex-wrap gap-2">
          <button className={tab(!job)} onClick={() => setSelected(null)}>New job</button>
          {jobs.map((j) => (
            <button key={j.id} className={tab(j.id === selected)} onClick={() => setSelected(j.id)}>
              {[j.company, j.title].filter(Boolean).join(", ") || "Untitled job"}
            </button>
          ))}
        </nav>

        {error && <p role="alert" className="text-red-700">{error}</p>}

        <form onSubmit={addJob} className={job ? "hidden" : "space-y-3"}>
          <select name="resumeId" required className={box} aria-label="Resume">
            {resumes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          {resumes.length === 0 && <p>Upload a resume on the Resumes page first.</p>}
          <input name="title" placeholder="Job title (optional)" className={box} />
          <input name="link" type="url" placeholder="Job link (optional if you paste the description)" className={box} />
          <textarea name="description" placeholder="Job description (optional if you add a link)" className={`${box} h-56`} />
          <button disabled={loading || !resumes.length}
            className="rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white disabled:opacity-40">
            {loading ? "Analysing…" : "Analyse and save"}
          </button>
        </form>

        {a && (
          <article key={job.id} className="space-y-6">
            <div>
              <h2 className="text-2xl font-semibold">{job.title || "Untitled job"}</h2>
              <button onClick={() => rename(job)} className="mr-4 text-blue-700 underline">Rename</button>
              <p className="text-slate-600">Compared with {a.resumeName}</p>
              {job.link && <a href={job.link} target="_blank" rel="noreferrer" className="text-blue-700 underline">Open job post</a>}
              {a.job.eligibility.length > 0 && <p className="mt-2">Check you’re eligible: {a.job.eligibility.join("; ")}</p>}
            </div>
            <Checklist title="Must-haves" met={a.match.mustHaveMatched} missing={a.match.mustHaveMissing} />
            <Checklist title="Nice-to-haves" met={a.match.niceToHaveMatched} missing={a.match.niceToHaveMissing} />
            {a.email ? (
              <section>
                <h3 className="mb-2 font-semibold">Draft email</h3>
                <textarea aria-label="Draft email" defaultValue={a.email} className={`${box} h-64`} />
              </section>
            ) : (
              <div>
                <p className="mb-2">Want a draft application email for this job?</p>
                <button onClick={() => generateEmail(job.id)} disabled={loading}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white disabled:opacity-40">
                  {loading ? "Writing…" : "Generate email"}
                </button>
              </div>
            )}
            <CompanyResearch jobId={job.id} saved={a.research} />
            <button onClick={() => remove(job.id)} className="text-red-700 underline">Delete job</button>
          </article>
        )}
      </div>
    </main>
  );
}