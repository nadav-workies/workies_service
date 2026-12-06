import { toast } from "@/components/ui/use-toast";
import LinkVerifyForm from "@/components/room-booking/LinkVerifyForm";

// Shown to a signed-in user whose account is not yet matched to a customer.
export default function LinkBanner({ me, onSent }) {
  if (me.kind === "pending") {
    return (
      <div className="rounded-2xl border border-border bg-accent p-4" role="status">
        <p className="font-bold">בקשת השיוך אומתה וממתינה לאישור</p>
        <p className="text-sm mt-1">ביקשת שיוך ל״{me.request?.text}״. צוות השירות מאשר בדרך כלל עד יום עסקים. אחרי האישור אפשר להזמין חדרים על חשבון הקרדיטים.</p>
      </div>
    );
  }

  const done = () => { toast({ title: "האימות הצליח", description: "בקשת השיוך נשלחה לצוות השירות." }); onSent(); };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <div>
        <p className="font-bold">{me.kind === "rejected" ? "בקשת השיוך לא אושרה" : "כדי להזמין חדר צריך לשייך את החשבון ללקוח"}</p>
        <p className="text-sm text-muted-foreground mt-1">
          {me.kind === "rejected" && me.request?.reason ? `${me.request.reason}. ` : ""}
          הזינו את המייל או הטלפון שרשומים אצלנו בכרטיס הלקוח. נבדוק במערכת ונשלח קוד אימות למייל המקושר.
        </p>
      </div>
      <LinkVerifyForm onDone={done} />
    </div>
  );
}