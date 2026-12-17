import { useCallback, useRef, useState } from "react";

/** An in-page "are you sure?" (never window.confirm).
 *  const [confirm, dialog] = useConfirm(); `await confirm(text)` → true/false; render {dialog}. */
export function useConfirm() {
  const [ask, setAsk] = useState(null);
  const resolver = useRef(null);
  const confirm = useCallback((text) => new Promise((res) => { resolver.current = res; setAsk(text); }), []);
  const answer = (v) => { resolver.current?.(v); resolver.current = null; setAsk(null); };
  const dialog = ask && (
    <div role="alertdialog" aria-modal="false" aria-label="Please confirm" className="mb-5 border-l-2 border-[#b42318] bg-paper-2 p-4 dark:border-[#ff9b8f]">
      <p className="font-semibold">{ask}</p>
      <div className="mt-3 flex gap-3">
        <button type="button" onClick={() => answer(true)} className="btn !min-h-[40px] bg-[#b42318] text-white" autoFocus>Delete</button>
        <button type="button" onClick={() => answer(false)} className="btn-outline !min-h-[40px]">Keep it</button>
      </div>
    </div>
  );
  return [confirm, dialog];
}
