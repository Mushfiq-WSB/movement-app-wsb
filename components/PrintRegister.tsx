"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import type { Movement } from "@/lib/supabase";
import { monthLabel, shortDate, weekday, prettyTime } from "@/lib/dates";

/** Hidden on screen; becomes the page when the user prints / saves as PDF. One page group per person. */
export default function PrintRegister({ month, rows }: { month: string; rows: Movement[] }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const sorted = [...rows].sort((a, b) => a.movement_date.localeCompare(b.movement_date) || (a.out_time || "").localeCompare(b.out_time || ""));
  const people = Array.from(new Set(sorted.map((r) => r.user_id)));
  const generated = new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

  return createPortal(
    <div className="print-area">
      {people.length === 0 && (
        <div className="ph"><h1>Web Soft BD</h1><h2>MOVEMENT REGISTER</h2><p>{monthLabel(month)}: no entries</p></div>
      )}
      {people.map((uid) => {
        const mine = sorted.filter((r) => r.user_id === uid);
        const last = mine[mine.length - 1];
        return (
          <section className="person" key={uid}>
            <div className="ph">
              <h1>Web Soft BD</h1>
              <h2>MOVEMENT REGISTER</h2>
              <p>
                <b>{last.full_name}</b> · {last.designation} · {monthLabel(month)} · {mine.length} entr{mine.length === 1 ? "y" : "ies"}
              </p>
            </div>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 22 }}>SL</th>
                  <th style={{ width: 62 }}>Date</th>
                  <th style={{ width: 90 }}>Type</th>
                  <th style={{ width: 100 }}>Place</th>
                  <th>Purpose</th>
                  <th style={{ width: 60 }}>Out</th>
                  <th style={{ width: 60 }}>Return</th>
                  <th style={{ width: 130 }}>Remarks</th>
                  <th style={{ width: 70 }}>Signature</th>
                </tr>
              </thead>
              <tbody>
                {mine.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td>{shortDate(r.movement_date)}<br />{weekday(r.movement_date)}</td>
                    <td>{r.movement_type}</td>
                    <td>{r.place}</td>
                    <td>{r.purpose}</td>
                    <td>{prettyTime(r.out_time)}</td>
                    <td>{prettyTime(r.return_time)}</td>
                    <td>{r.remarks}</td>
                    <td></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="sign">
              <span>Staff signature</span>
              <span>Checked by</span>
              <span>Approved by</span>
            </div>
            <p style={{ fontSize: 9, color: "#555", marginTop: 8 }}>Generated {generated} · Web Soft BD Movement Register</p>
          </section>
        );
      })}
    </div>,
    document.body
  );
}
