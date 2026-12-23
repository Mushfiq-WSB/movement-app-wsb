"use client";

import { useEffect, useState } from "react";
import { supabase, STATUSES, NEEDS_REASON, LATE_REASONS } from "@/lib/supabase";
import { todayISO, prettyDate } from "@/lib/dates";
import { useDevelopers } from "./useDevelopers";

const LAST_DEV = "wsb-task-last-dev";

export default function ReportForm({
  editKey,
  onSaved,
}: {
  editKey: { name: string; date: string } | null;
  onSaved: () => void;
}) {
  const { developers, error: devErr } = useDevelopers();
  const active = developers.filter((d) => d.active);

  const [name, setName] = useState(editKey?.name || "");
  const [date, setDate] = useState(editKey?.date || todayISO());
  const [status, setStatus] = useState<string>("Office");
  const [tasks, setTasks] = useState("");
  const [reason, setReason] = useState("");
  const [lateReason, setLateReason] = useState(LATE_REASONS[0]);
  const [lateWork, setLateWork] = useState(false);
  const [lateNote, setLateNote] = useState("");
  const [existing, setExisting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Remember the last developer picked on this phone
  useEffect(() => {
    if (!editKey) {
      try { const n = localStorage.getItem(LAST_DEV); if (n) setName(n); } catch {}
    }
  }, [editKey]);

  // Load an existing entry for this person + date so it can be edited
  useEffect(() => {
    if (!name || !date) return;
    let stop = false;
    (async () => {
      const { data } = await supabase
        .from("wsb_task_reports")
        .select("*")
        .eq("developer_name", name)
        .eq("report_date", date)
        .maybeSingle();
      if (stop) return;
      if (data) {
        setExisting(true);
        setStatus(data.status);
        setTasks(data.tasks || "");
        const r: string = data.reason || "";
        const m = r.match(/^\[(.+?)\]\s*(.*)$/s);
        if (data.status === "Late Office" && m && LATE_REASONS.includes(m[1])) {
          setLateReason(m[1]); setReason(m[2]);
        } else setReason(r);
        setLateWork(!!data.late_work);
        setLateNote(data.late_work_note || "");
      } else {
        setExisting(false);
        setStatus("Office"); setTasks(""); setReason(""); setLateWork(false); setLateNote("");
        setLateReason(LATE_REASONS[0]);
      }
    })();
    return () => { stop = true; };
  }, [name, date]);

  const isLeave = status === "Leave";
  const needsReason = NEEDS_REASON.includes(status);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!name) return setMsg({ ok: false, text: "Select your name." });
    if (!isLeave && !tasks.trim()) return setMsg({ ok: false, text: "Write today's task list." });
    if (needsReason && !reason.trim() && !(status === "Late Office" && lateReason !== "Other"))
      return setMsg({ ok: false, text: "Write the reason." });
    if (lateWork && !lateNote.trim())
      return setMsg({ ok: false, text: "Write what late work / meeting you did." });

    const fullReason =
      status === "Late Office" ? `[${lateReason}] ${reason.trim()}`.trim() : needsReason ? reason.trim() : reason.trim() || null;

    setBusy(true);
    const { error } = await supabase.from("wsb_task_reports").upsert(
      {
        developer_name: name,
        report_date: date,
        status,
        tasks: isLeave ? (tasks.trim() || null) : tasks.trim(),
        reason: fullReason || null,
        late_work: lateWork,
        late_work_note: lateWork ? lateNote.trim() : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "developer_name,report_date" }
    );
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    try { localStorage.setItem(LAST_DEV, name); } catch {}
    setExisting(true);
    setMsg({ ok: true, text: `${existing ? "Updated" : "Submitted"}: ${name}, ${prettyDate(date)}` });
    onSaved();
  }

  return (
    <form className="page" onSubmit={submit}>
      <div className="card">
        <label className="f">Developer</label>
        <select className="input" value={name} onChange={(e) => setName(e.target.value)}>
          <option value="">Select your name</option>
          {active.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
          {name && !active.some((d) => d.name === name) && <option value={name}>{name}</option>}
        </select>
        {devErr && <div className="msg err">{devErr}</div>}

        <label className="f">Date</label>
        <input className="input" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
        {existing && <div className="muted" style={{ marginTop: 6 }}>Already submitted for this date. Saving will update it.</div>}

        <label className="f">Status</label>
        <div className="chips">
          {STATUSES.map((s) => (
            <button type="button" key={s} className={`chip ${status === s ? "on" : ""}`} onClick={() => setStatus(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {status === "Late Office" && (
          <>
            <label className="f">Why late?</label>
            <select className="input" value={lateReason} onChange={(e) => setLateReason(e.target.value)}>
              {LATE_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </>
        )}

        {needsReason && (
          <>
            <label className="f">
              {isLeave ? "Leave reason" : status === "Work From Home" ? "Why work from home?" : status === "Late Office" ? "Details" : "Reason"}
            </label>
            <textarea className="input" style={{ minHeight: 80 }} value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder={isLeave ? "e.g. Sick leave / family program" : "Write the reason"} />
          </>
        )}

        {!isLeave && (
          <>
            <label className="f">Task list</label>
            <textarea className="input" value={tasks} onChange={(e) => setTasks(e.target.value)}
              placeholder={"1. Fixed login bug in FarmData portal\n2. Meeting with client\n3. ..."} />
          </>
        )}

        {status === "Visit" && (
          <>
            <label className="f">Visit place / client (optional)</label>
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. BMD Agargaon" />
          </>
        )}

        <label className="check">
          <input type="checkbox" checked={lateWork} onChange={(e) => setLateWork(e.target.checked)} />
          <span><b>Worked late / late-night meeting</b><br />
            <span className="muted">Tick if you worked after office hours or had a late-night meeting (this can explain a late office next day).</span>
          </span>
        </label>
        {lateWork && (
          <>
            <label className="f">What did you do late? (time, meeting with whom)</label>
            <textarea className="input" style={{ minHeight: 80 }} value={lateNote} onChange={(e) => setLateNote(e.target.value)}
              placeholder="e.g. 10pm-1am deployment for NHWS; late-night call with Japan partner" />
          </>
        )}

        {msg && <div className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div>}
        <button className="btn" disabled={busy}>{busy ? "Saving..." : existing ? "Update report" : "Submit report"}</button>
      </div>
      <div className="footer">Made by Mushfiq Us Saleheen · Web Soft BD</div>
    </form>
  );
}
