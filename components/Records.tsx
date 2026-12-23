"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase, type Profile, type Movement } from "@/lib/supabase";
import { monthRange, thisMonth, prettyDate, monthLabel, prettyTime, weekday } from "@/lib/dates";
import { downloadMonthlyExcel } from "@/lib/excel";
import PrintRegister from "./PrintRegister";

export default function Records({
  mode, profile, onEdit,
}: { mode: "mine" | "all"; profile: Profile; onEdit: (m: Movement) => void }) {
  const [month, setMonth] = useState(thisMonth());
  const [who, setWho] = useState("");
  const [people, setPeople] = useState<Profile[]>([]);
  const [rows, setRows] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const { first, last } = monthRange(month);
  const isAdmin = profile.role === "admin";

  useEffect(() => {
    if (mode !== "all") return;
    supabase.from("profiles").select("*").order("full_name").then(({ data }) => setPeople((data as Profile[]) || []));
  }, [mode]);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from("movements").select("*")
      .gte("movement_date", first).lte("movement_date", last)
      .order("movement_date", { ascending: false }).order("created_at", { ascending: false });
    if (mode === "mine") q = q.eq("user_id", profile.id);
    else if (who) q = q.eq("user_id", who);
    const { data, error } = await q;
    if (error) setErr(error.message);
    else { setErr(""); setRows((data as Movement[]) || []); }
    setLoading(false);
  }, [first, last, mode, who, profile.id]);

  useEffect(() => { load(); }, [load]);

  const groups = useMemo(() => {
    const m = new Map<string, Movement[]>();
    for (const r of rows) m.set(r.movement_date, [...(m.get(r.movement_date) || []), r]);
    return Array.from(m.entries());
  }, [rows]);

  const typeCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.movement_type, (m.get(r.movement_type) || 0) + 1);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  const label = mode === "mine"
    ? profile.full_name || "Me"
    : who ? people.find((p) => p.id === who)?.full_name || "Staff" : "All_Staff";

  async function remove(r: Movement) {
    if (!confirm(`Delete the ${r.movement_type} entry of ${prettyDate(r.movement_date)}?`)) return;
    const { error } = await supabase.from("movements").delete().eq("id", r.id);
    if (error) alert(error.message); else load();
  }

  const canChange = (r: Movement) => r.user_id === profile.id || isAdmin;

  return (
    <div className="page">
      <div className="card no-print">
        <div className="row">
          <div>
            <label className="f">Month</label>
            <input className="input" type="month" value={month} onChange={(e) => setMonth(e.target.value || thisMonth())} />
          </div>
          {mode === "all" && (
            <div>
              <label className="f">Staff</label>
              <select className="input" value={who} onChange={(e) => setWho(e.target.value)}>
                <option value="">Everyone</option>
                {people.map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="stats">
          <div className="stat"><b>{rows.length}</b><span>Entries</span></div>
          {typeCounts.slice(0, 5).map(([t, n]) => <div className="stat" key={t}><b>{n}</b><span>{t}</span></div>)}
        </div>
        <div className="btnrow">
          <button type="button" className="btn green" disabled={loading}
            onClick={() => setNote(`Downloaded ${downloadMonthlyExcel(month, rows, label)}`)}>⬇ Excel</button>
          <button type="button" className="btn" disabled={loading} onClick={() => window.print()}>🖨 PDF / Print</button>
        </div>
        <p className="muted" style={{ margin: "8px 0 0" }}>
          {monthLabel(month)} report. For PDF choose <b>Save as PDF</b> in the print screen.
        </p>
        {note && <div className="msg ok">{note}</div>}
      </div>

      <div className="card no-print">
        <h2>Entries</h2>
        {err && <div className="msg err">{err}</div>}
        {loading && <p className="muted">Loading...</p>}
        {!loading && !rows.length && <p className="muted">No movement entries in {monthLabel(month)}.</p>}
        {groups.map(([d, list]) => (
          <div key={d}>
            <div className="daygroup">{weekday(d)}, {prettyDate(d)}</div>
            {list.map((r) => (
              <div className="entry" key={r.id}>
                <div className="head">
                  <div>
                    {mode === "all" && <div className="name">{r.full_name}</div>}
                    {mode === "all" && <div className="sub">{r.designation}</div>}
                    {mode === "mine" && <div className="name">{r.place || r.movement_type}</div>}
                  </div>
                  <span className="badge">{r.movement_type}</span>
                </div>
                <div className="text">{r.purpose}</div>
                <div className="meta">
                  {mode === "all" && r.place && <span>📍 {r.place}</span>}
                  {(r.out_time || r.return_time) && <span>🕘 {prettyTime(r.out_time) || "?"} → {prettyTime(r.return_time) || "?"}</span>}
                  {r.remarks && <span>📝 {r.remarks}</span>}
                </div>
                {canChange(r) && (
                  <div className="actions">
                    <button onClick={() => onEdit(r)}>Edit</button>
                    <button onClick={() => remove(r)} style={{ color: "var(--bad)" }}>Delete</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <PrintRegister month={month} rows={rows} />
    </div>
  );
}
