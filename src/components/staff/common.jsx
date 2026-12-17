// Small building blocks shared by the staff content editors.

export function Panel({ title, hint, children }) {
  return (
    <section>
      <h2 className="font-display text-display-s">{title}</h2>
      {hint && <p className="mb-5 mt-1 max-w-prose text-sm text-ink-2">{hint}</p>}
      {children}
    </section>
  );
}

export function Field({ label, hint, optional, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}{optional && <span className="font-normal text-ink-2"> (optional)</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-2">{hint}</span>}
    </label>
  );
}

export function SaveBar({ saving, onCancel, label = "Save", className = "" }) {
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <button type="submit" disabled={saving} className="btn-primary !min-h-[44px]">{saving ? "Saving…" : label}</button>
      {onCancel && <button type="button" onClick={onCancel} className="btn-outline !min-h-[44px]">Cancel</button>}
    </div>
  );
}

export function Badge({ children }) {
  return <span className="ml-1 inline-block rounded-full border border-ink/20 px-2 py-0.5 align-middle text-[0.6875rem] font-semibold uppercase tracking-wide text-ink-2">{children}</span>;
}
