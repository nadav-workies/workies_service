import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Discount code. The server decides whether it applies, and its answer is shown next to the field.
export default function AioCoupon({ applied, onApply, result, error, busy }) {
  const [code, setCode] = useState(applied);
  const message = error || (applied && result ? result.message : null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onApply(code.trim()); }} className="space-y-1">
      <label htmlFor="aio-coupon" className="text-xs font-medium text-muted-foreground">קוד הנחה</label>
      <div className="flex gap-2">
        <input id="aio-coupon" value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" style={{ textAlign: "right" }}
          className="h-11 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
        <Button type="submit" variant="outline" disabled={busy || code.trim() === applied} className="h-11 rounded-xl font-semibold">החלה</Button>
      </div>
      {message && <p role="alert" className={cn("text-xs", error || !result?.applied ? "text-destructive" : "text-muted-foreground")}>{message}</p>}
    </form>
  );
}