"use client";

import { useEffect, useState } from "react";
import { supabase, type Profile, type Movement } from "@/lib/supabase";
import { todayISO, prettyDate } from "@/lib/dates";
import { useTypes } from "./useTypes";

const PLACE_HINT: Record<string, string> = {
  "Work From Home": "Home (optional)",
  "Site / Project Visit": "e.g. BMD Agargaon / FFWC office",
  "Meeting Visit": "e.g. BD Com, Motijheel",
  "Holiday Work": "Office / Home",
};

export default function EntryForm({
  profile, editing, onDone,
}: { profile: Profile; editing: Movement | null; onDone: (goBack: boolean) => void }) {
  const { types } = useTypes();
  const active = types.filter((t) => t.active || t.name === editing?.movement_type);

  const [date, setDate] = useState(editing?.movement_date || todayISO());
  const [type, setType] = useState(editing?.movement_type || "");
  const [place, setPlace] = useState(editing?.place || "");
  const [purpose, setPurpose] = useState(editing?.purpose || "");
  const [outTime, setOutTime] = useState(editing?.out_time?.slice(0, 5) || "");
  const [returnTime, setReturnTime] = useState(editing?.return_time?.slice(0, 5) || "");
  const [remarks, setRemarks] = useState(editing?.remarks || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { if (!type && active.length) setType(active[0].name); }, [active, type]);

  const forOther = editing && editing.user_id !== profile.id;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!type) return setMsg({ ok: false, text: "Select the movement type." });
    if (!purpose.trim()) return setMsg({ ok: false, text: "Write the purpose." });
    const row = {
      movement_date: date,
      movement_type: type,
      place: place.trim() || null,
      purpose: purpose.trim(),
      out_time: outTime || null,
      return_time: returnTime || null,
      remarks: remarks.trim() || null,
    };
    setBusy(true);
    const { error } = editing
      ? await supabase.from("movements").update(row).eq("id", editing.id)
      : await supabase.from("movements").insert(row);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: error.message });
    if (editing) return onDone(true);
    setMsg({ ok: true, text: `Saved: ${type}, ${prettyDate(date)}` });
    setPlace(""); setPurpose(""); setOutTime(""); setReturnTime(""); setRemarks("");
  }

  return (
    <form className="page" onSubmit={submit}>
      <div className="card">
        <div className="row">
          <div>
            <label className="f">Name</label>
            <input className="input" readOnly value={(forOther ? editing?.full_name : profile.full_name) || ""} />
          </div>
          <div>
            <label className="f">Designation</label>
            <input className="input" readOnly value={(forOther ? editing?.designation : profile.designation) || ""} />
          </div>
        </div>
        <label className="f">Date <span className="req">*</span></label>
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />

        <label className="f">Movement type <span className="req">*</span></label>
        <div className="chips">
          {active.map((t) => (
            <button type="button" key={t.id} className={`chip ${type === t.name ? "on" : ""}`} onClick={() => setType(t.name)}>
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <label className="f">Place / Location</label>
        <input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={PLACE_HINT[type] || "Where?"} />

        <label className="f">Purpose <span className="req">*</span></label>
        <textarea className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}
          placeholder="e.g. Tender support / Client meeting about FFWC website / Night deployment" />

        <div className="row">
          <div>
            <label className="f">Leaving time</label>
            <input className="input" type="time" value={outTime} onChange={(e) => setOutTime(e.target.value)} />
          </div>
          <div>
            <label className="f">Return time</label>
            <input className="input" type="time" value={returnTime} onChange={(e) => setReturnTime(e.target.value)} />
          </div>
        </div>

        <label className="f">Remarks</label>
        <textarea className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. Full day and extra duty, left office 8:30 PM" />

        {msg && <div className={`msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div>}
        <div className="btnrow">
          {editing && <button type="button" className="btn ghost" onClick={() => onDone(true)}>Cancel</button>}
          <button className="btn" disabled={busy}>{busy ? "Saving..." : editing ? "Update entry" : "Save entry"}</button>
        </div>
      </div>
      <p className="muted" style={{ margin: "0 4px" }}>
        Only enter days you were not working normally in the office: work from home, visits, meetings, holiday or night work.
      </p>
    </form>
  );
}
