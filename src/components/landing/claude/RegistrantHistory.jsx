import { useState } from "react";
import { History, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Internal indicator, Nadav only: is this "שיווק עם Claude" registrant already known to Workies. Never shown on the public page.
export const OWNER_EMAILS = ["nadav@workies.co.il", "nadav@selfiebiz.co.il"];
export const isOwner = user => OWNER_EMAILS.includes(String(user?.email || "").toLowerCase());

const KINDS = {
  tenant: ["לקוח/ה במתחם", "bg-emerald-50 text-emerald-700 border-emerald-200"],
  office: ["התעניין/ה במשרד", "bg-blue-50 text-blue-700 border-blue-200"],
  event: ["אירועים", "bg-purple-50 text-purple-700 border-purple-200"],
  podcast: ["פודקאסט", "bg-pink-50 text-pink-700 border-pink-200"],
  booking: ["הזמין/ה חלל", "bg-teal-50 text-teal-700 border-teal-200"],
  meeting: ["הייתה פגישה", "bg-indigo-50 text-indigo-700 border-indigo-200"],
  community: ["נשות עסקים", "bg-rose-50 text-rose-700 border-rose-200"],
  contact: ["A-List", "bg-amber-50 text-amber-700 border-amber-200"],
  referral: ["הופנה/תה", "bg-cyan-50 text-cyan-700 border-cyan-200"],
  mailing: ["ברשימת תפוצה", "bg-zinc-100 text-zinc-700 border-zinc-200"],
  history: ["טופל/ה בעבר", "bg-zinc-100 text-zinc-700 border-zinc-200"],
  blocked: ["ביקש/ה לא ליצור קשר", "bg-rose-50 text-rose-700 border-rose-200"],
};
const ORDER = ["blocked", "tenant", "office", "meeting", "event", "booking", "podcast", "community", "referral", "contact", "history", "mailing"];
const known = h => !!h && (h.existing || h.blocked);

export function RegistrantHistoryFilter({ history, leads, value, onChange }) {
  if (!history) return null;
  const n = leads.filter(l => known(history.matches[l.id])).length;
  return <div className="flex flex-wrap items-center gap-2 text-sm">
    <span className="text-muted-foreground">חיווי פנימי:</span>
    {[["", "כולם", leads.length], ["known", "קיים במערכת", n], ["new", "חדשים", leads.length - n]].map(([k, label, count]) =>
      <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k}
        className={cn("rounded-full border px-3 min-h-9 text-xs font-medium", value === k ? "bg-primary text-primary-foreground border-primary" : "bg-card text-muted-foreground hover:border-primary/40")}>{label} · {count}</button>)}
    {!history.remote_ok && <span className="text-xs text-amber-700">ההנטר לא ענה, מוצג רק מה שיש באפליקציה הזו</span>}
  </div>;
}

export const matchesFilter = (history, lead, filter) => !filter || !history || (filter === "known") === known(history.matches[lead.id]);

export default function RegistrantHistory({ h }) {
  const [open, setOpen] = useState(false);
  if (!h) return null;
  if (!known(h)) return <p className="text-xs text-muted-foreground border border-dashed rounded-lg px-3 py-2">חיווי פנימי: לא נמצא/ה במערכת (נרשם/ת חדש/ה)</p>;
  const kinds = ORDER.filter(k => h.kinds.includes(k));
  return <div className="rounded-lg border border-primary/30 bg-primary/5">
    <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="w-full flex flex-wrap items-center gap-1.5 px-3 py-2 text-right">
      <History className="w-4 h-4 text-primary shrink-0" />
      <span className="text-sm font-semibold">קיים/ת במערכת</span>
      {kinds.map(k => <span key={k} className={cn("rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", KINDS[k][1])}>{KINDS[k][0]}</span>)}
      <ChevronDown className={cn("w-4 h-4 ms-auto text-muted-foreground transition-transform", open && "rotate-180")} />
    </button>
    {open && <ul className="space-y-1.5 px-3 pb-3">
      {h.items.map((it, i) => <li key={`${it.system}-${it.id}-${i}`} className="rounded-md border bg-card px-2.5 py-1.5 text-xs">
        <div className="flex items-center justify-between gap-2"><span className="font-semibold">{it.label}</span><span className="text-muted-foreground tabular-nums whitespace-nowrap">{it.date}</span></div>
        <div className="text-muted-foreground">{[it.status && `סטטוס: ${it.status}`, it.owner && `מטפל/ת: ${it.owner}`, it.detail, it.system].filter(Boolean).join(" · ")}</div>
      </li>)}
      <li className="text-[11px] text-muted-foreground">פנימי, רק לנדב. הנרשם/ת לא רואה את זה.</li>
    </ul>}
  </div>;
}
