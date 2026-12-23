"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase, adminCall, type Profile, type Role, ROLE_LABEL } from "@/lib/supabase";
import { useTypes } from "./useTypes";

function tempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const a = new Uint32Array(8);
  crypto.getRandomValues(a);
  return "Wsb@" + Array.from(a, (n) => chars[n % chars.length]).join("");
}

export default function Users({ me }: { me: Profile }) {
  const [users, setUsers] = useState<Profile[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(tempPassword());
  const [role, setRole] = useState<Role>("staff");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [share, setShare] = useState("");
  const { types, reload: reloadTypes } = useTypes();
  const [newType, setNewType] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.rpc("directory");
    setUsers((data as Profile[]) || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const appUrl = typeof window !== "undefined" ? window.location.origin : "";

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null); setShare("");
    setBusy(true);
    try {
      await adminCall({ action: "create_user", email, password, role, full_name: name });
      setShare(`Movement Register (Web Soft BD)\nLink: ${appUrl}\nEmail: ${email.trim().toLowerCase()}\nTemporary password: ${password}\nAfter login, set your own name, email, password and designation.`);
      setMsg({ ok: true, text: `${ROLE_LABEL[role]} account created. Send the details below.` });
      setEmail(""); setName(""); setPassword(tempPassword()); setRole("staff");
      load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  }

  async function act(body: Record<string, unknown>, done?: string) {
    setMsg(null); setShare("");
    try {
      await adminCall(body);
      if (done) setMsg({ ok: true, text: done });
      load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }

  async function reset(u: Profile) {
    if (!confirm(`Reset the password of ${u.full_name || u.email}? They will have to set up again.`)) return;
    const pw = tempPassword();
    await act({ action: "reset_password", user_id: u.id, password: pw });
    setShare(`Movement Register (Web Soft BD)\nLink: ${appUrl}\nEmail: ${u.email}\nTemporary password: ${pw}`);
  }

  async function addType(e: React.FormEvent) {
    e.preventDefault();
    const n = newType.trim();
    if (!n) return;
    const { error } = await supabase.from("movement_types").insert({ name: n, sort: 50 });
    if (error) setMsg({ ok: false, text: error.code === "23505" ? `${n} already exists.` : error.message });
    else { setNewType(""); reloadTypes(); }
  }
  async function toggleType(id: number, active: boolean) {
    await supabase.from("movement_types").update({ active: !active }).eq("id", id);
    reloadTypes();
  }

  return (
    <div className="page">
      <form className="card" onSubmit={create}>
        <h2>Create account</h2>
        <p className="muted" style={{ marginTop: -6 }}>
          Give a temporary email and password. At first login the person sets their own name, email, password and designation.
        </p>
        <label className="f">Temporary email <span className="req">*</span></label>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. redwan@wsb.net" required />
        <label className="f">Name (optional)</label>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="They can change it later" />
        <div className="row">
          <div>
            <label className="f">Temporary password</label>
            <input className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <div>
            <label className="f">Role</label>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              <option value="staff">Staff</option>
              <option value="auditor">Auditor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
        <button className="btn" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
        {msg && <div className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div>}
        {share && (
          <>
            <textarea className="input" readOnly value={share} style={{ marginTop: 10, minHeight: 120, fontFamily: "monospace", fontSize: 13 }} />
            <button type="button" className="btn ghost" onClick={() => navigator.clipboard?.writeText(share)}>Copy details</button>
          </>
        )}
      </form>

      <div className="card">
        <h2>Accounts ({users.length})</h2>
        {users.map((u) => u.is_owner && u.id !== me.id ? (
          <div className="user" key={u.id}>
            <b>{u.full_name}</b>
            <div className="muted">{u.designation}</div>
          </div>
        ) : (
          <div className={`user ${u.active ? "" : "off"}`} key={u.id}>
            <div className="top">
              <div>
                <b>{u.full_name || "(not set up yet)"}</b>{u.id === me.id && " (you)"}
                <div className="muted">{u.designation || "—"} · {u.email}</div>
                {!u.setup_done && <div className="muted" style={{ color: "#a06b00" }}>Waiting for first login</div>}
              </div>
              <span className="badge">{ROLE_LABEL[u.role]}</span>
            </div>
            <div className="controls">
              <select value={u.role} onChange={(e) => act({ action: "set_role", user_id: u.id, role: e.target.value }, "Role updated.")}>
                <option value="staff">Staff</option>
                <option value="auditor">Auditor</option>
                <option value="admin">Admin</option>
              </select>
              <button type="button" onClick={() => reset(u)}>Reset password</button>
              {u.id !== me.id && (
                <button type="button" onClick={() => act({ action: "set_active", user_id: u.id, active: !u.active }, u.active ? "Account deactivated." : "Account activated.")}>
                  {u.active ? "Deactivate" : "Activate"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <form className="card" onSubmit={addType}>
        <h2>Movement types</h2>
        <div className="chips">
          {types.map((t) => (
            <button type="button" key={t.id} className={`chip ${t.active ? "on" : ""}`} onClick={() => toggleType(t.id, t.active)} title="Tap to show / hide">
              {t.name}
            </button>
          ))}
        </div>
        <p className="muted">Tap a type to hide or show it in the entry form.</p>
        <div className="row" style={{ alignItems: "center" }}>
          <input className="input" value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="New type, e.g. Training" />
          <button className="btn small" style={{ flex: "none" }}>Add</button>
        </div>
      </form>
    </div>
  );
}
