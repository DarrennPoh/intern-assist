"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPassword() {
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    const res = await fetch("/api/auth/forgot", { method: "POST", body: JSON.stringify(body) });
    setMessage(res.ok ? (await res.json()).message : "Something went wrong. Try again.");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-20 text-slate-900">
      <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-3">
        <h1 className="text-3xl font-bold">Forgot your login?</h1>
        <p>We’ll email your username and a password reset link.</p>
        <input name="email" type="email" required placeholder="Email" className="w-full rounded-lg border border-slate-300 bg-white p-3" />
        <button className="w-full rounded-lg bg-blue-700 p-3 font-medium text-white">Send email</button>
        {message && <p role="status">{message}</p>}
        <Link href="/login" className="text-blue-700 underline">Back to log in</Link>
      </form>
    </main>
  );
}