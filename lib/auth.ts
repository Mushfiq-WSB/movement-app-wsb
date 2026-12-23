// One shared login for the whole team (embedded on purpose: frontend-only app).
export const LOGIN_EMAIL = "task@wsb.net";
export const LOGIN_PASSWORD = "wsb2211";
const KEY = "wsb-task-auth";

export function isLoggedIn() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
export function login(email: string, password: string) {
  const ok = email.trim().toLowerCase() === LOGIN_EMAIL && password === LOGIN_PASSWORD;
  if (ok) {
    try { localStorage.setItem(KEY, "1"); } catch {}
  }
  return ok;
}
export function logout() {
  try { localStorage.removeItem(KEY); } catch {}
}
