"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, type Profile, type Movement, ROLE_LABEL } from "@/lib/supabase";
import Login from "@/components/Login";
import Setup from "@/components/Setup";
import EntryForm from "@/components/EntryForm";
import Records from "@/components/Records";
import Users from "@/components/Users";
import ProfileTab from "@/components/ProfileTab";
import InstallPrompt from "@/components/InstallPrompt";

type Tab = "entry" | "mine" | "all" | "users" | "profile";

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("entry");
  const [editing, setEditing] = useState<Movement | null>(null);
  const [problem, setProblem] = useState("");

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) { setProfile(null); setLoading(false); return; }
    const { data, error } = await supabase.rpc("my_profile").maybeSingle();
    if (error) setProblem(error.message);
    setProfile((data as Profile) || null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    const stuck = setTimeout(() => setLoading(false), 8000);
    supabase.auth.getSession()
      .then(({ data }) => { setSession(data.session); loadProfile(data.session); })
      .catch(() => setLoading(false))
      .finally(() => clearTimeout(stuck));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") loadProfile(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  async function logout() {
    await supabase.auth.signOut();
    setTab("entry");
    setEditing(null);
  }

  if (loading) return <div className="center">Loading...</div>;
  if (!session) return (<><Login /><InstallPrompt top /></>);

  if (!profile || !profile.active) {
    return (
      <div className="login">
        <div className="card">
          <h1>Account not active</h1>
          <p className="sub muted">
            {problem || "Your account has not been activated. Please contact the admin of Web Soft BD Movement Register."}
          </p>
          <button className="btn" onClick={logout}>Logout</button>
        </div>
      </div>
    );
  }

  if (!profile.setup_done) return <Setup profile={profile} onDone={() => loadProfile(session)} onLogout={logout} />;

  const canSeeAll = profile.role === "admin" || profile.role === "auditor";
  const isAdmin = profile.role === "admin";
  const tabs: { id: Tab; icon: string; label: string; show: boolean }[] = [
    { id: "entry", icon: "📝", label: editing ? "Edit" : "New Entry", show: true },
    { id: "mine", icon: "📅", label: "My Records", show: true },
    { id: "all", icon: "📊", label: "All Staff", show: canSeeAll },
    { id: "users", icon: "👥", label: "Users", show: isAdmin },
    { id: "profile", icon: "👤", label: "Profile", show: true },
  ];
  const title: Record<Tab, string> = {
    entry: editing ? "Edit Movement" : "New Movement",
    mine: "My Movement Records",
    all: "All Staff Records",
    users: "User Management",
    profile: "My Profile",
  };

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          {title[tab]}
          <small>{profile.full_name} · {profile.designation}</small>
        </h1>
        <span className="rolepill">{ROLE_LABEL[profile.role]}</span>
      </header>

      {tab === "entry" && (
        <EntryForm
          profile={profile}
          editing={editing}
          onDone={(goBack) => { setEditing(null); if (goBack) setTab(canSeeAll && editing && editing.user_id !== profile.id ? "all" : "mine"); }}
        />
      )}
      {tab === "mine" && <Records mode="mine" profile={profile} onEdit={(m) => { setEditing(m); setTab("entry"); }} />}
      {tab === "all" && canSeeAll && <Records mode="all" profile={profile} onEdit={(m) => { setEditing(m); setTab("entry"); }} />}
      {tab === "users" && isAdmin && <Users me={profile} />}
      {tab === "profile" && <ProfileTab profile={profile} onSaved={() => loadProfile(session)} onLogout={logout} />}

      <nav className="tabbar">
        <div className="inner">
          {tabs.filter((t) => t.show).map((t) => (
            <button key={t.id} className={tab === t.id ? "on" : ""}
              onClick={() => { if (t.id !== "entry") setEditing(null); setTab(t.id); }}>
              <span className="ic">{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
      </nav>
      <InstallPrompt />
    </div>
  );
}
