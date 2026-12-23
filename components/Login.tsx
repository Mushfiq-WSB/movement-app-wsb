"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (error) setErr(error.message === "Invalid login credentials" ? "Wrong email or password." : error.message);
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <img className="logo" src="/icon-192.png" alt="" />
        <h1>Movement Register</h1>
        <p className="sub muted">Web Soft BD</p>
        <label className="f">Email</label>
        <input className="input" type="email" autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <label className="f">Password</label>
        <input className="input" type="password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        {err && <div className="msg err">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? "Signing in..." : "Login"}</button>
        <p className="muted" style={{ textAlign: "center", marginTop: 14 }}>
          No account or forgot password? Ask the admin.
        </p>
      </form>
    </div>
  );
}
