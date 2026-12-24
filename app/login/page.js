"use client";

import { useState } from "react";

export default function Login() {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const body = Object.fromEntries(new FormData(e.target));
    const res = await fetch(`/api/auth/${isNew ? "register" : "login"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) window.location.href = "/";
    else setError((await res.json()).error);
  }

  const input = "w-full rounded-lg border border-slate-300 bg-white p-3";

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-20 text-slate-900">
      <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-3">
        <h1 className="text-3xl font-bold">{isNew ? "Create account" : "Log in"}</h1>
        {isNew && <input name="email" type="email" placeholder="Email" required className={input} />}
        <input name="username" placeholder="Username" required className={input} />
        <input name="password" type="password" placeholder="Password" required className={input} />
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button className="w-full rounded-lg bg-blue-700 p-3 font-medium text-white">
          {isNew ? "Create account" : "Log in"}
        </button>
        <button type="button" onClick={() => { setIsNew(!isNew); setError(""); }} className="text-blue-700 underline">
          {isNew ? "I already have an account" : "Create an account"}
        </button>
        <a href="/forgot-password" className="block text-blue-700 underline">Forgot username or password?</a>
      </form>
    </main>
  );
}