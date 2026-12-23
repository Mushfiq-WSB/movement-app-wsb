"use client";

import { useEffect, useState } from "react";
import { isLoggedIn, logout } from "@/lib/auth";
import Login from "@/components/Login";
import ReportForm from "@/components/ReportForm";
import Records from "@/components/Records";
import Developers from "@/components/Developers";

type Tab = "submit" | "records" | "team";

export default function Home() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<Tab>("submit");
  const [editKey, setEditKey] = useState<{ name: string; date: string } | null>(null);

  useEffect(() => {
    setAuthed(isLoggedIn());
    setReady(true);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  if (!ready) return null;
  if (!authed) return <Login onDone={() => setAuthed(true)} />;

  const titles: Record<Tab, string> = { submit: "Daily Report", records: "Records & Excel", team: "Developers" };

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          {titles[tab]}
          <small>Web Soft BD · Task Report</small>
        </h1>
        <button onClick={() => { logout(); setAuthed(false); }}>Logout</button>
      </header>

      {tab === "submit" && <ReportForm editKey={editKey} onSaved={() => setEditKey(null)} />}
      {tab === "records" && (
        <Records onEdit={(name, date) => { setEditKey({ name, date }); setTab("submit"); }} />
      )}
      {tab === "team" && <Developers />}

      <nav className="tabbar">
        <div className="inner">
          <button className={tab === "submit" ? "on" : ""} onClick={() => setTab("submit")}>
            <span className="ic">📝</span>Submit
          </button>
          <button className={tab === "records" ? "on" : ""} onClick={() => setTab("records")}>
            <span className="ic">📊</span>Records
          </button>
          <button className={tab === "team" ? "on" : ""} onClick={() => setTab("team")}>
            <span className="ic">👥</span>Developers
          </button>
        </div>
      </nav>
    </div>
  );
}
