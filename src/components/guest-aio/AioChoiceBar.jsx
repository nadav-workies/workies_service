import { X } from "lucide-react";
import AioTimeRange from "@/components/guest-aio/AioTimeRange";
import { clock, showDate } from "@/lib/guestAio";

// Shows what was chosen. The next screens (the space page and the quote form) will continue from here.
export default function AioChoiceBar({ choice, onClear }) {
  return (
    <>
      <div className="h-20" />
      <div dir="rtl" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{choice.kind === "quote" ? "בקשת הצעת מחיר" : "נבחר להזמנה"}{choice.space ? `: ${choice.space.name}` : ""}</p>
            <p className="truncate text-xs text-muted-foreground">
              {showDate(choice.date)}{choice.start && <> · <AioTimeRange start={clock(choice.start)} end={clock(choice.end)} /></>}
            </p>
          </div>
          <button type="button" onClick={onClear} aria-label="ביטול הבחירה" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}