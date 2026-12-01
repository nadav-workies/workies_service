import { Button } from "@/components/ui/button";
import { shekel } from "@/lib/bookingAdmin";

// Shown in the booking window when the customer does not have enough credits.
export default function ShortageNotice({ s, onBuy }) {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm space-y-2" role="alert">
      <p className="font-semibold text-amber-900">אי אפשר להשלים את ההזמנה: חסרים {s.missing} קרדיטים</p>
      <ul className="text-amber-900 space-y-0.5">
        <li>נדרשים להזמנה: {s.needed}</li>
        <li>זמינים מההקצאה החודשית: {s.monthly_left}</li>
        <li>זמינים מחבילות שנרכשו: {s.prepaid_left}</li>
      </ul>
      {s.missing_price ? <p className="text-amber-900">לפי המחירון, השעות החסרות עולות {shekel(s.missing_price)} + מע״מ.</p> : null}
      <p className="text-amber-900">אפשר לקצר את ההזמנה, או לרכוש חבילת קרדיטים ולחזור להזמין.</p>
      <Button type="button" className="h-11 w-full bg-blue-600 text-white hover:bg-blue-700" onClick={onBuy}>רכישת חבילת קרדיטים</Button>
    </div>
  );
}