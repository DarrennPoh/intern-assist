"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function Resumes() {
  const [resumes, setResumes] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/resumes");
    if (res.status === 401) return (window.location.href = "/login");
    setResumes(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function send(url, method, fields) {
    setError("");
    let body;
    if (fields) {
      body = new FormData();
      for (const [key, value] of Object.entries(fields)) body.append(key, value);
    }
    const res = await fetch(url, { method, body });
    if (!res.ok) setError((await res.json()).error);
    await load();
  }

  function pick(e, url, method) {
    const file = e.target.files[0];
    if (file) send(url, method, { file });
    e.target.value = "";
  }

  function rename(resume) {
    const name = window.prompt("New name", resume.name);
    if (name) send(`/api/resumes/${resume.id}`, "PATCH", { name });
  }

  const link = "cursor-pointer text-blue-700 underline";

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12 text-slate-900">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Your resumes</h1>
          <Link href="/" className={link}>Jobs</Link>
        </header>

        <label className="inline-block cursor-pointer rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white focus-within:outline-2">
          Upload PDF
          <input type="file" accept="application/pdf" className="sr-only"
            onChange={(e) => pick(e, "/api/resumes", "POST")} />
        </label>

        {error && <p role="alert" className="text-red-700">{error}</p>}
        {resumes.length === 0 && <p>No resumes yet. Upload one to start.</p>}

        <ul className="divide-y divide-slate-200">
          {resumes.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-4 py-3">
              <span className="min-w-0 flex-1 break-words">{r.name}</span>
              <button className={link} onClick={() => rename(r)}>Rename</button>
              <label className={`${link} focus-within:outline-2`}>
                Replace
                <input type="file" accept="application/pdf" className="sr-only"
                  onChange={(e) => pick(e, `/api/resumes/${r.id}`, "PATCH")} />
              </label>
              <button className={link}
                onClick={() => window.confirm(`Delete ${r.name}?`) && send(`/api/resumes/${r.id}`, "DELETE")}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}