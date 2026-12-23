"use client";

import { useEffect, useState } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = "wsb-movement-install-dismissed";

/** Asks visitors to install the app (Android/desktop Chrome prompt, iPhone instructions). */
export default function InstallPrompt({ top = false }: { top?: boolean }) {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    let dismissed = 0;
    try { dismissed = Number(localStorage.getItem(KEY) || 0); } catch {}
    if (Date.now() - dismissed < 3 * 24 * 3600 * 1000) return;

    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); setShow(true); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => setShow(false);
    window.addEventListener("appinstalled", onInstalled);

    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios/i.test(ua)) { setIos(true); setShow(true); }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!show) return null;
  const close = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} setShow(false); };

  return (
    <div className={`install no-print ${top ? "top" : ""}`}>
      <img src="/icon-192.png" alt="" />
      <div className="t">
        <b>Install Movement Register</b>
        {ios ? "Tap Share, then “Add to Home Screen”." : "Add it to your phone like an app."}
      </div>
      {evt && (
        <button className="go" onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null); setShow(false); }}>
          Install
        </button>
      )}
      <button className="x" aria-label="Close" onClick={close}>✕</button>
    </div>
  );
}
