import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioTimeRange from "@/components/guest-aio/AioTimeRange";
import { clock } from "@/lib/guestAio";

// Someone took the slot while the customer was filling the form. What they filled stays, and other hours are offered.
export default function AioSlotTaken({ taken, onPick, onOther }) {
  return (
    <div role="alert" className="space-y-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4">
      <p className="font-semibold">המועד נתפס ברגעים האחרונים</p>
      {taken.loading && <Loader2 className="h-5 w-5 animate-spin" />}
      {taken.options.length > 0 && (
        <>
          <p className="text-sm">פנוי באותו יום:</p>
          <div className="flex flex-wrap gap-2">
            {taken.options.map((a) => (
              <button key={a.start} type="button" onClick={() => onPick(clock(a.start), clock(a.end))} className="h-11 rounded-xl border border-input bg-card px-3 text-sm font-semibold hover:bg-accent">
                <AioTimeRange start={clock(a.start)} end={clock(a.end)} />
              </button>
            ))}
          </div>
        </>
      )}
      <Button type="button" variant="outline" onClick={onOther} className="h-11 rounded-xl font-semibold">בחירת מועד אחר</Button>
    </div>
  );
}