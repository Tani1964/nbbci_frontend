import { useEffect, useState } from "react";

// A single polite status message for the whole app (screen readers hear it too).
let pushToast = () => {};
export const toast = (msg) => pushToast(msg);

export function Toaster() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let t;
    pushToast = (m) => { setMsg(m); clearTimeout(t); t = setTimeout(() => setMsg(""), 2600); };
    return () => { pushToast = () => {}; clearTimeout(t); };
  }, []);
  return (
    <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 transition-opacity duration-300 ${msg ? "opacity-100" : "opacity-0"}`}>
      {msg && <span className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper shadow-lg">{msg}</span>}
    </div>
  );
}
