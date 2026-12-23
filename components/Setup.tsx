"use client";

import { useState } from "react";
import type { Profile } from "@/lib/supabase";
import { saveMyAccount, checkPassword } from "@/lib/account";

export default function Setup({ profile, onDone, onLogout }: { profile: Profile; onDone: () => void; onLogout: () => void }) {
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [designation, setDesignation] = useState(profile.designation || "");
  const [email, setEmail] = useState(profile.email || "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const pw = checkPassword(password, confirm);
    if (pw) return setErr(pw);
    setBusy(true);
    try {
      await saveMyAccount(profile, { full_name: fullName, designation, email, password, finishSetup: true });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <img className="logo" src="/icon-192.png" alt="" />
        <h1>Set up your account</h1>
        <p className="sub muted">First login: enter your details and choose your own password.</p>

        <label className="f">Full name <span className="req">*</span></label>
        <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Md. Redwan Hossain" required />
        <label className="f">Designation <span className="req">*</span></label>
        <input className="input" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="e.g. Software Engineer" required />
        <label className="f">Your email <span className="req">*</span></label>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <p className="muted" style={{ margin: "6px 0 0" }}>Replace the temporary email with your own. You will log in with it.</p>
        <label className="f">New password <span className="req">*</span></label>
        <input className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" required />
        <label className="f">Confirm new password <span className="req">*</span></label>
        <input className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />

        {err && <div className="msg err">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? "Saving..." : "Save and continue"}</button>
        <button type="button" className="btn ghost" onClick={onLogout}>Logout</button>
      </form>
    </div>
  );
}
