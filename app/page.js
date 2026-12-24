"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CompanyResearch from "./CompanyResearch";
import JobChat from "./JobChat";

const primary = "rounded-lg bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-40";
const quiet = "text-sm text-slate-600 underline hover:text-slate-900";
const field = "w-full rounded-lg border border-slate-300 bg-white p-3";

function Requirements({ title, met, missing }) {
  const total = met.length + missing.length;
  if (!total) return null;
  return (
    <section>
      <h3 className="font-semibold">{title} <span className="font-normal text-slate-500">{met.length} of {total} met</span></h3>
      <ul className="mt-2 space-y-1">
        {missing.map((t) => <li key={t} className="rounded-md bg-amber-50 px-3 py-2"><b className="mr-2 text-amber-800">Gap</b>{t}</li>)}
      </ul>
      {met.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-emerald-800">Show {met.length} met</summary>
          <ul className="mt-1 divide-y divide-slate-100">
            {met.map((t) => <li key={t} className="px-3 py-1.5">{t}</li>)}
          </ul>
        </details>
      )}
    </section>
  );
}

export default function Home() {
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [selected, setSelected] = useState(null); // null shows the new job form
  const [view, setView] = useState("Requirements");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      const [j, r] = await Promise.all([fetch("/api/jobs"), fetch("/api/resumes")]);
      if (j.status === 401) return (window.location.href = "/login");
      setJobs(await j.json());
      setResumes(await r.json());
    }
    load();
  }, []);

  function open(id) {
    setSelected(id);
    setView("Requirements");
    setError("");
    setCopied(false);
  }

  const patch = (id, change) => setJobs((list) => list.map((j) => (j.id === id ? change(j) : j)));

  async function call(url, method, data) {
    setError("");
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: data && JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) setError(body.error);
    return res.ok ? body : null;
  }

  async function addJob(e) {
    e.preventDefault();
    const form = e.target;
    setBusy(true);
    const job = await call("/api/jobs", "POST", Object.fromEntries(new FormData(form)));
    setBusy(false);
    if (!job) return;
    setJobs((list) => [job, ...list]);
    form.reset();
    open(job.id);
  }

  async function rename(job) {
    const title = window.prompt("Job title", job.title ?? "");
    if (!title?.trim()) return;
    const body = await call(`/api/jobs/${job.id}`, "PATCH", { title });
    if (body) patch(job.id, (j) => ({ ...j, title: body.title }));
  }

  async function toggleApplied(job) {
    const body = await call(`/api/jobs/${job.id}`, "PATCH", { applied: !job.applied });
    if (body) patch(job.id, (j) => ({ ...j, ...body }));
  }

  // Clicking the chosen option again clears it
  async function setOutcome(job, value) {
    const outcome = job.outcome === value ? null : value;
    const body = await call(`/api/jobs/${job.id}`, "PATCH", { outcome });
    if (body) patch(job.id, (j) => ({ ...j, ...body }));
  }

  async function remove(id) {
    if (!window.confirm("Delete this job?")) return;
    if (!(await call(`/api/jobs/${id}`, "DELETE"))) return;
    setJobs((list) => list.filter((j) => j.id !== id));
    open(null);
  }

  async function generateEmail(id) {
    setBusy(true);
    const body = await call(`/api/jobs/${id}/email`, "POST");
    setBusy(false);
    if (body) patch(id, () => body);
  }

  async function logOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  const job = jobs.find((j) => j.id === selected);
  const a = job?.analysis;
  const tint = { accepted: "bg-green-200 text-green-950", rejected: "bg-red-200 text-red-950" };
  const jobItem = (j) =>
    `w-full rounded-lg px-3 py-2 text-left ${
      tint[j.outcome]
        ? `${tint[j.outcome]} ${j.id === selected ? "ring-2 ring-blue-700 ring-inset" : ""}`
        : j.id === selected ? "bg-blue-700 text-white" : "hover:bg-slate-200"
    }`;
  const choice = (on, colour) => `rounded-lg border px-4 py-1.5 font-medium ${on ? colour : "border-slate-300 bg-white"}`;
  const item = (on) => `w-full rounded-lg px-3 py-2 text-left ${on ? "bg-blue-700 text-white" : "hover:bg-slate-200"}`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <span className="text-lg font-bold">Intern Maxxing</span>
        <div className="flex gap-4">
          <Link href="/resumes" className={quiet}>Resumes</Link>
          <button onClick={logOut} className={quiet}>Log out</button>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-6 px-5 py-6 md:grid-cols-[14rem_1fr]">
        <nav className="max-h-60 space-y-1 overflow-y-auto md:max-h-[80vh]">
          <button className={item(!job)} onClick={() => open(null)}>+ New job</button>
          {jobs.map((j) => (
            <button key={j.id} className={jobItem(j)} onClick={() => open(j.id)}>
              <span className="block truncate font-medium">{j.applied && "✓ "}{j.company || "Unknown company"}</span>
              <span className="block truncate text-sm opacity-80">{j.title || "Untitled job"}</span>
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          {error && <p role="alert" className="text-red-700">{error}</p>}

          <form onSubmit={addJob} className={job ? "hidden" : "space-y-3"}>
            <h2 className="text-xl font-semibold">Add a job</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="title" placeholder="Job title (optional)" className={field} />
              <select name="resumeId" required aria-label="Resume" className={field}>
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <input name="link" type="url" placeholder="Job link (optional if you paste the description)" className={field} />
            <textarea name="description" placeholder="Job description (optional if you add a link)" className={`${field} h-40`} />
            {!resumes.length && <p>Upload a resume on the Resumes page first.</p>}
            <button disabled={busy || !resumes.length} className={primary}>{busy ? "Analysing…" : "Analyse and save"}</button>
          </form>

          {a && (
            <article key={job.id} className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold">{job.title || "Untitled job"}</h2>
                <p className="text-sm text-slate-500">{job.company} · compared with {a.resumeName}</p>
                <div className="mt-1 flex gap-4">
                  {job.link && <a href={job.link} target="_blank" rel="noreferrer" className={quiet}>Job post</a>}
                  <button onClick={() => rename(job)} className={quiet}>Rename</button>
                  <button onClick={() => remove(job.id)} className="text-sm text-red-700 underline">Delete</button>
                </div>
              </div>

              <label className="flex w-fit items-center gap-2">
                <input type="checkbox" checked={job.applied ?? false} onChange={() => toggleApplied(job)} />
                Applied
              </label>

              {job.applied && (
                <div className="flex gap-2">
                  <button onClick={() => setOutcome(job, "accepted")} aria-pressed={job.outcome === "accepted"}
                    className={choice(job.outcome === "accepted", "border-green-700 bg-green-700 text-white")}>Accepted</button>
                  <button onClick={() => setOutcome(job, "rejected")} aria-pressed={job.outcome === "rejected"}
                    className={choice(job.outcome === "rejected", "border-red-700 bg-red-700 text-white")}>Rejected</button>
                </div>
              )}

              <div className="flex gap-5 border-b border-slate-200">
                {["Requirements", "Research", "Email"].map((name) => (
                  <button key={name} onClick={() => setView(name)} aria-pressed={view === name}
                    className={`-mb-px border-b-2 pb-2 ${view === name ? "border-blue-700 font-semibold" : "border-transparent text-slate-500"}`}>
                    {name}
                  </button>
                ))}
              </div>

              <div className={view === "Requirements" ? "space-y-5" : "hidden"}>
                {a.job.eligibility.length > 0 && <p className="text-sm">Check you’re eligible: {a.job.eligibility.join("; ")}</p>}
                <Requirements title="Must-haves" met={a.match.mustHaveMatched} missing={a.match.mustHaveMissing} />
                <Requirements title="Nice-to-haves" met={a.match.niceToHaveMatched} missing={a.match.niceToHaveMissing} />
              </div>

              <div className={view === "Research" ? "" : "hidden"}>
                <CompanyResearch jobId={job.id} saved={a.research}
                  onDone={(research) => patch(job.id, (j) => ({ ...j, analysis: { ...j.analysis, research } }))} />
              </div>

              <div className={view === "Email" ? "space-y-3" : "hidden"}>
                {a.email ? (
                  <>
                    <textarea aria-label="Draft email" value={a.email} className={`${field} h-72`}
                      onChange={(e) => { setCopied(false); patch(job.id, (j) => ({ ...j, analysis: { ...j.analysis, email: e.target.value } })); }} />
                    <button className={primary} onClick={async () => { await navigator.clipboard.writeText(a.email); setCopied(true); }}>
                      {copied ? "Copied" : "Copy email"}
                    </button>
                    <a className={`${primary} ml-3 inline-block`}
                      href={`mailto:?subject=${encodeURIComponent(`Application: ${job.title || "Internship"}`)}&body=${encodeURIComponent(a.email)}`}>
                      Open in email app
                    </a>
                  </>
                ) : (
                  <>
                    <p>No email yet. Researching the company first is optional.</p>
                    <button onClick={() => generateEmail(job.id)} disabled={busy} className={primary}>
                      {busy ? "Writing…" : "Generate email"}
                    </button>
                  </>
                )}
              </div>
            </article>
          )}
        </div>
      </div>

      {a && (
        <JobChat key={job.id} jobId={job.id} email={a.email}
          onEmail={(email) => patch(job.id, (j) => ({ ...j, analysis: { ...j.analysis, email } }))} />
      )}
    </main>
  );
}