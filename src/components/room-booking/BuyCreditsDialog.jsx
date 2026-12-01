import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { bookingApi } from "@/lib/roomBooking";
import { shekel } from "@/lib/bookingAdmin";

// Buying a credit package: opens a secure payment page. The credits load once the payment is confirmed.
export default function BuyCreditsDialog({ data, shortage, onClose }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const buy = async (hours) => {
    setBusy(hours);
    setError("");
    try {
      const res = await bookingApi("buy_package", { hours });
      if (res.preview) {
        toast({ title: "תצוגת לקוח · לא בוצעה רכישה", description: `הלקוח היה עובר לדף תשלום מאובטח של ${shekel(res.price_gross)} כולל מע״מ.` });
        return onClose();
      }
      window.location.href = res.payment_url;
    } catch (e) { setError(e.message); setBusy(null); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-md max-h-[92dvh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>רכישת חבילת קרדיטים</DialogTitle>
          <DialogDescription>קרדיט אחד לשעה בחדר ישיבות. תוקף החבילה שנה מיום הרכישה, והיא לא מתאפסת בסוף החודש.</DialogDescription>
        </DialogHeader>
        {shortage && <p className="text-sm rounded-xl bg-amber-100 text-amber-900 p-3">חסרים לך {shortage.missing} קרדיטים להזמנה שבחרת. אחרי הרכישה אפשר לחזור ולהזמין.</p>}
        <ul className="space-y-2">
          {data.packages.map((p) => (
            <li key={p.hours} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
              <div>
                <p className="font-semibold">{p.hours} קרדיטים <span className="text-xs font-medium text-emerald-700">· {p.discount}% הנחה</span></p>
                <p className="text-sm text-muted-foreground">{shekel(p.gross)} כולל מע״מ · {shekel(Math.round((p.price / p.hours) * 100) / 100)} לשעה + מע״מ</p>
              </div>
              <Button className="h-11 shrink-0" disabled={!!busy} onClick={() => buy(p.hours)}>{busy === p.hours ? "פותח…" : "לרכישה"}</Button>
            </li>
          ))}
        </ul>
        {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}