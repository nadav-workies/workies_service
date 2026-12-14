import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

const call = async (payload) => (await base44.functions.invoke("bookingEmails", payload)).data;

// Always-visible switch for room booking update emails. The app itself keeps working either way.
export default function BookingEmailsToggle({ className, embedded }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["booking-emails"], queryFn: () => call({ action: "get" }) });
  const save = useMutation({
    mutationFn: (muted) => call({ action: "set", muted }),
    onSuccess: (res) => {
      qc.setQueryData(["booking-emails"], res);
      toast({ title: res.muted ? "עדכוני ההזמנות במייל הושתקו" : "עדכוני ההזמנות במייל חודשו", description: res.muted ? "ההזמנות ממשיכות להופיע כאן כרגיל." : undefined });
    },
    onError: () => toast({ title: "השינוי לא נשמר", description: "נסו שוב בעוד רגע." }),
  });
  const muted = !!data?.muted;

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", embedded ? "border-t border-border pt-3" : "rounded-2xl border border-border bg-card px-4 py-3", className)}>
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", muted ? "bg-muted text-muted-foreground" : "bg-accent text-foreground")}>
          {muted ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">עדכוני הזמנות במייל</p>
          <p className="text-xs text-muted-foreground">{isLoading ? "טוען…" : muted ? "מושתקים. לא יישלחו מיילים על הזמנות חדרים." : "פעילים. נשלח מייל על כל אישור, שינוי וביטול."}</p>
        </div>
      </div>
      <Button type="button" variant={muted ? "default" : "outline"} className="h-11 shrink-0" disabled={isLoading || save.isPending} onClick={() => save.mutate(!muted)}>
        {save.isPending ? <Loader2 className="animate-spin" /> : muted ? <Bell /> : <BellOff />}
        {muted ? "חידוש קבלת עדכונים" : "השתקת עדכונים"}
      </Button>
    </div>
  );
}