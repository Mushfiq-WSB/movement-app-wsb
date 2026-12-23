"use client";

import { useState } from "react";
import { type Profile, ROLE_LABEL } from "@/lib/supabase";
import { saveMyAccount, checkPassword } from "@/lib/account";

export default function ProfileTab({ profile, onSaved, onLogout }: { profile: Profile; onSaved: () => void; onLogout: () => void }) {
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [designation, setDesignation] = useState(profile.designation || "");
  const [email, setEmail] = useState(profile.email || "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (password || confirm) {
      const pw = checkPassword(password, confirm);
      if (pw) return setMsg({ ok: false, text: pw });
    }
    setBusy(true);
    try {
      await saveMyAccount(profile, { full_name: fullName, designation, email, password: password || undefined });
      setPassword(""); setConfirm("");
      setMsg({ ok: true, text: "Profile saved." });
      onSaved();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  }

  return (
    <form className="page" onSubmit={submit}>
      <div className="card">
        <h2>Account</h2>
        <p className="muted" style={{ marginTop: -6 }}>Role: <b>{ROLE_LABEL[profile.role]}</b></p>
        <label className="f">Full name</label>
        <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <label className="f">Designation</label>
        <input className="input" value={designation} onChange={(e) => setDesignation(e.target.value)} />
        <label className="f">Email (login)</label>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <h3>Change password (optional)</h3>
        <input className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" />
        <input className="input" style={{ marginTop: 8 }} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" />

        {msg && <div className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div>}
        <button className="btn" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
      </div>
      <button type="button" className="btn ghost" style={{ marginTop: 0 }} onClick={onLogout}>Logout</button>
      <div className="footer">Movement Register · Web Soft BD · Made by Mushfiq Us Saleheen</div>
    </form>
  );
}
