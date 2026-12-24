"use client";

import { useState } from "react";
import Link from "next/link";

export default function ResetPassword() {
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const token = new URLSearchParams(window.location.search).get("token");
    const password = new FormData(e.target).get("password");
    const res = await fetch("/api/auth/reset", { method: "POST", body: JSON.stringify({ token, password }) });
    const body = await res.json();
    setMessage(body.message ?? body.error);
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-20 text-slate-900">
      <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-3">
        <h1 className="text-3xl font-bold">New password</h1>
        <input name="password" type="password" minLength={8} maxLength={72} required placeholder="At least 8 characters" className="w-full rounded-lg border border-slate-300 bg-white p-3" />
        <button className="w-full rounded-lg bg-blue-700 p-3 font-medium text-white">Change password</button>
        {message && <p role="status">{message}</p>}
        <Link href="/login" className="text-blue-700 underline">Go to log in</Link>
      </form>
    </main>
  );
}