"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useDevelopers } from "./useDevelopers";

export default function Developers() {
  const { developers, loading, error, reload } = useDevelopers();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    const { error } = await supabase.from("wsb_developers").insert({ name: n });
    if (error) setMsg({ ok: false, text: error.code === "23505" ? `${n} already exists.` : error.message });
    else { setMsg({ ok: true, text: `${n} added.` }); setName(""); reload(); }
  }

  async function toggle(id: number, active: boolean) {
    const { error } = await supabase.from("wsb_developers").update({ active: !active }).eq("id", id);
    if (error) setMsg({ ok: false, text: error.message });
    else reload();
  }

  return (
    <div className="page">
      <form className="card" onSubmit={add}>
        <h2>Add developer</h2>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Sumaiya" />
        {msg && <div className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div>}
        <button className="btn">Add</button>
      </form>
      <div className="card">
        <h2>Team</h2>
        {error && <div className="msg err">{error}</div>}
        {loading && <p className="muted">Loading...</p>}
        {developers.map((d) => (
          <div className={`devrow ${d.active ? "" : "off"}`} key={d.id}>
            <span className="n">{d.name}</span>
            <button onClick={() => toggle(d.id, d.active)}>{d.active ? "Deactivate" : "Activate"}</button>
          </div>
        ))}
        <p className="muted">Deactivated developers are hidden from the dropdown, but their old reports stay in the records and Excel.</p>
      </div>
    </div>
  );
}
