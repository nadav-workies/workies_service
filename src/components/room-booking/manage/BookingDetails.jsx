import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { stamp } from "@/lib/bookingAdmin";

export default function BookingDetails({ b, statusKey }) {
  const approved = ["awaiting_payment", "confirmed"].includes(b.status);
  const steps = [
    ["נוצרה", true],
    [b.status === "rejected" ? "נדחתה" : "אישור", approved || b.status === "rejected"],
    ["תשלום", b.status === "confirmed"],
    ["התקיימה", statusKey === "done"],
  ];
  const rows = [
    ["מזמין/ה", [b.user_name, b.user_email].filter(Boolean).join(" · ")],
    ["לקוח", b.account_name],
    ["נושא", b.title],
    ["משתתפים", b.attendees],
    ["סדרה", b.series_id && `מופע ${b.series_index} מתוך ${b.series_count}`],
    ["הערות", b.notes],
    ["סיבת הדחייה", b.decision_reason],
    ["בוטלה", b.cancelled_at && `${stamp(b.cancelled_at)} · ${b.cancelled_by || ""}`],
    ["שולם", b.paid_at && stamp(b.paid_at)],
  ].filter(([, v]) => v);
  const log = [...(b.log || [])].reverse();

  return (
    <div className="border-t border-border bg-background/60 p-4 pr-6 space-y-5">
      <ol className="flex flex-wrap gap-x-6 gap-y-2">
        {steps.map(([label, done]) => (
          <li key={label} className={cn("flex items-center gap-2 text-sm", done ? "font-semibold" : "text-muted-foreground")}>
            <span className={cn("w-6 h-6 rounded-full inline-flex items-center justify-center border", done ? "bg-foreground text-background border-foreground" : "border-input")}>{done && <Check className="w-3.5 h-3.5" />}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="grid gap-6 md:grid-cols-2">
        <dl className="space-y-2 text-sm">
          {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="break-words">{v}</dd></div>)}
        </dl>
        <div>
          <p className="text-sm font-bold mb-2">יומן פעילות</p>
          {!log.length ? <p className="text-sm text-muted-foreground">אין פעולות רשומות.</p> : (
            <ul className="space-y-2 text-sm">
              {log.map((l, i) => <li key={i} className="flex gap-3"><span className="text-muted-foreground tabular-nums shrink-0">{stamp(l.at)}</span><span>{l.action}{l.by ? ` · ${l.by}` : ""}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}