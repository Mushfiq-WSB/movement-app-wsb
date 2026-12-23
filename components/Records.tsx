"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase, type Report } from "@/lib/supabase";
import { monthRange, thisMonth, prettyDate, monthLabel, daysBetween } from "@/lib/dates";
import { downloadMonthlyReport } from "@/lib/exportExcel";
import { useDevelopers } from "./useDevelopers";

export default function Records({ onEdit }: { onEdit: (name: string, date: string) => void }) {
  const { developers } = useDevelopers();
  const [month, setMonth] = useState(thisMonth());
  const [who, setWho] = useState("");
  const [rows, setRows] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");

  const { first, last } = monthRange(month);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("wsb_task_reports")
      .select("*")
      .gte("report_date", first)
      .lte("report_date", last)
      .order("report_date", { ascending: false })
      .order("developer_name", { ascending: true });
    if (error) setErr(error.message);
    else { setErr(""); setRows(data || []); }
    setLoading(false);
  }, [first, last]);

  useEffect(() => { load(); }, [load]);

  const shown = useMemo(() => (who ? rows.filter((r) => r.developer_name === who) : rows), [rows, who]);
  const groups = useMemo(() => {
    const m = new Map<string, Report[]>();
    for (const r of shown) m.set(r.report_date, [...(m.get(r.report_date) || []), r]);
    return Array.from(m.entries());
  }, [shown]);

  const days = daysBetween(first, last).length;
  const count = (s: string) => shown.filter((r) => r.status === s).length;

  async function remove(r: Report) {
    if (!confirm(`Delete ${r.developer_name}'s report for ${prettyDate(r.report_date)}?`)) return;
    const { error } = await supabase.from("wsb_task_reports").delete().eq("id", r.id);
    if (error) alert(error.message);
    else load();
  }

  function download() {
    const names = developers.filter((d) => d.active).map((d) => d.name);
    const pick = who ? rows.filter((r) => r.developer_name === who) : rows;
    const f = downloadMonthlyReport(month, pick, who ? [who] : names);
    setNote(`Downloaded ${f}`);
  }

  return (
    <div className="page">
      <div className="card">
        <div className="row">
          <div>
            <label className="f">Month</label>
            <input className="input" type="month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value || thisMonth())} />
          </div>
          <div>
            <label className="f">Developer</label>
            <select className="input" value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">All</option>
              {developers.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <p className="muted" style={{ margin: "10px 0" }}>
          {monthLabel(month)}: {prettyDate(first)} to {prettyDate(last)} ({days} days)
        </p>
        <div className="stats">
          <div className="stat"><b>{shown.length}</b><span>Entries</span></div>
          <div className="stat"><b>{count("Office")}</b><span>Office</span></div>
          <div className="stat"><b>{count("Work From Home")}</b><span>WFH</span></div>
          <div className="stat"><b>{count("Visit")}</b><span>Visit</span></div>
          <div className="stat"><b>{count("Late Office")}</b><span>Late</span></div>
          <div className="stat"><b>{count("Leave")}</b><span>Leave</span></div>
        </div>
        <button className="btn green" onClick={download} disabled={loading}>
          ⬇ Download Excel ({monthLabel(month)}{who ? `, ${who}` : ""})
        </button>
        {note && <div className="msg ok">{note}</div>}
      </div>

      <div className="card">
        <h2>Entries</h2>
        {err && <div className="msg err">{err}</div>}
        {loading && <p className="muted">Loading...</p>}
        {!loading && !shown.length && <p className="muted">No entries for this month yet.</p>}
        {groups.map(([d, list]) => (
          <div key={d}>
            <div className="daygroup">{prettyDate(d)}</div>
            {list.map((r) => (
              <div className="entry" key={r.id}>
                <div className="head">
                  <span className="name">{r.developer_name}</span>
                  <span className={`badge ${r.status.replace(/ /g, "-")}`}>{r.status}</span>
                </div>
                {r.reason && (<><div className="lbl">Reason / note</div><div className="text">{r.reason}</div></>)}
                {r.tasks && (<><div className="lbl">Tasks</div><div className="text">{r.tasks}</div></>)}
                {r.late_work && <div className="late">🌙 Late work: {r.late_work_note}</div>}
                <div className="actions">
                  <button onClick={() => onEdit(r.developer_name, r.report_date)}>Edit</button>
                  <button onClick={() => remove(r)} style={{ color: "var(--bad)" }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
