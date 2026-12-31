import { useEffect, useRef, useState } from "react";
import { Accessibility, X, RotateCcw } from "lucide-react";
import "./a11y.css";

const KEY = "workies_a11y";
// The accessibility statement's address. Shown in the menu once Workies has one.
export const ACCESSIBILITY_STATEMENT_URL = null;

const TOGGLES = [
  { id: "contrast", label: "ניגודיות גבוהה" },
  { id: "gray", label: "גווני אפור" },
  { id: "links", label: "הדגשת קישורים וכפתורים" },
  { id: "focus", label: "הדגשת מיקוד מקלדת" },
  { id: "font", label: "גופן קריא" },
  { id: "spacing", label: "ריווח שורות" },
  { id: "still", label: "עצירת אנימציות" },
];
const EMPTY = { text: 0 };

function load() {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...EMPTY }; }
}
function apply(s) {
  const c = document.documentElement.classList;
  [1, 2, 3].forEach((n) => c.toggle(`a11y-text-${n}`, s.text === n));
  TOGGLES.forEach((t) => c.toggle(`a11y-${t.id}`, !!s[t.id]));
}

// The accessibility button and its menu, on every screen of the app. Settings stay on this device.
export default function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [s, setS] = useState(load);
  const panel = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    apply(s);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage may be blocked */ }
  }, [s]);

  useEffect(() => {
    if (!open) return undefined;
    panel.current?.querySelector("button")?.focus();
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); opener.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const set = (patch) => setS((p) => ({ ...p, ...patch }));
  const pill = (on) => `flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border px-3 text-right text-sm font-medium transition ${on ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white text-slate-900 hover:bg-slate-100"}`;

  return (
    <div dir="rtl" className="fixed bottom-4 left-4 z-[999]" style={{ fontSize: 16 }}>
      {open && (
        <div ref={panel} role="dialog" aria-modal="false" aria-labelledby="a11y-title"
          className="mb-3 max-h-[75vh] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-slate-300 bg-white p-4 text-slate-900 shadow-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="a11y-title" className="text-base font-bold">הגדרות נגישות</h2>
            <button type="button" onClick={() => { setOpen(false); opener.current?.focus(); }} aria-label="סגירת תפריט הנגישות" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100"><X className="h-5 w-5" /></button>
          </div>
          <div className="mb-3">
            <p className="mb-2 text-sm font-semibold">גודל טקסט</p>
            <div className="grid grid-cols-4 gap-1" role="group" aria-label="גודל טקסט">
              {["רגיל", "א+", "א++", "א+++"].map((l, n) => (
                <button key={l} type="button" aria-pressed={s.text === n} onClick={() => set({ text: n })}
                  className={`h-11 rounded-xl border text-sm font-bold ${s.text === n ? "border-blue-700 bg-blue-700 text-white" : "border-slate-300 bg-white hover:bg-slate-100"}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            {TOGGLES.map((t) => (
              <button key={t.id} type="button" aria-pressed={!!s[t.id]} onClick={() => set({ [t.id]: !s[t.id] })} className={pill(!!s[t.id])}>
                {t.label}<span aria-hidden="true">{s[t.id] ? "פעיל" : ""}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setS({ ...EMPTY })} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-semibold hover:bg-slate-100">
            <RotateCcw className="h-4 w-4" />איפוס ההגדרות
          </button>
          {ACCESSIBILITY_STATEMENT_URL && (
            <a href={ACCESSIBILITY_STATEMENT_URL} target="_blank" rel="noreferrer" className="mt-2 flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4">הצהרת נגישות</a>
          )}
        </div>
      )}
      <button ref={opener} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="הגדרות נגישות"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-700 text-white shadow-lg ring-2 ring-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-900">
        <Accessibility className="h-7 w-7" />
      </button>
    </div>
  );
}
