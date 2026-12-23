"use client";

import { useState } from "react";
import { login } from "@/lib/auth";

export default function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  return (
    <div className="login">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (login(email, password)) onDone();
          else setErr("Wrong email or password.");
        }}
      >
        <img className="logo" src="/icon-192.png" alt="" />
        <h1>Task Report</h1>
        <p className="sub muted">Web Soft BD developer team</p>
        <label className="f">Email</label>
        <input className="input" type="email" autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="task@wsb.net" required />
        <label className="f">Password</label>
        <input className="input" type="password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        {err && <div className="msg err">{err}</div>}
        <button className="btn" type="submit">Login</button>
      </form>
    </div>
  );
}
