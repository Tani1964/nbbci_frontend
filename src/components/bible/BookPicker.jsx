import { useEffect, useRef, useState } from "react";
import { PiXBold, PiCaretLeft } from "react-icons/pi";
import { BOOKS } from "../../data/bibleBooks";
import { bookById } from "../../lib/bible";

/** Book → chapter picker in a native modal <dialog> (focus trap and Escape built in). */
export default function BookPicker({ open, onClose, current, onPick }) {
  const dialog = useRef(null);
  const [testament, setTestament] = useState(bookById(current.book)?.t ?? "NT");
  const [book, setBook] = useState(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) { setBook(null); setTestament(bookById(current.book)?.t ?? "NT"); d.showModal(); }
    if (!open && d.open) d.close();
  }, [open, current.book]);

  const books = BOOKS.filter((b) => b.t === testament);
  const b = book ? bookById(book) : null;

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
      aria-labelledby="picker-title"
      className="bible-dialog m-0 h-[100dvh] max-h-none w-full max-w-none bg-paper p-0 text-ink backdrop:bg-black/40 sm:m-auto sm:h-auto sm:max-h-[85vh] sm:w-[min(46rem,92vw)] sm:rounded-md"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b hairline px-5 py-3">
          {b ? (
            <button type="button" onClick={() => setBook(null)} className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-ink-2 hover:text-ink">
              <PiCaretLeft aria-hidden className="h-5 w-5" /> All books
            </button>
          ) : (
            <div role="tablist" aria-label="Testament" className="flex gap-1 rounded-full bg-ink/5 p-1">
              {[["OT", "Old Testament"], ["NT", "New Testament"]].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={testament === id} type="button" onClick={() => setTestament(id)}
                  className={`min-h-[40px] rounded-full px-4 text-sm font-semibold transition-colors ${testament === id ? "bg-paper text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <h2 id="picker-title" className="sr-only">{b ? `Choose a chapter of ${b.name}` : "Choose a book"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5">
            <PiXBold aria-hidden className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {!b ? (
            <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {books.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => (x.chapters === 1 ? onPick({ book: x.id, chapter: 1 }) : setBook(x.id))}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-sm px-3 text-left font-display text-lg transition-colors hover:bg-ink/5 ${x.id === current.book ? "bg-plum/10 text-plum" : ""}`}>
                    {x.name}
                    <span className="font-sans text-xs text-ink-2">{x.chapters}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className="mb-4 font-display text-display-s">{b.name}</p>
              <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                {Array.from({ length: b.chapters }, (_, i) => i + 1).map((c) => (
                  <li key={c}>
                    <button type="button" onClick={() => onPick({ book: b.id, chapter: c })}
                      aria-label={`${b.name} chapter ${c}`}
                      className={`grid aspect-square w-full min-h-[44px] place-items-center rounded-sm border hairline font-semibold tabular-nums transition-colors hover:border-plum hover:text-plum ${b.id === current.book && c === current.chapter ? "border-plum bg-plum text-plum-ink hover:text-plum-ink" : ""}`}>
                      {c}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
