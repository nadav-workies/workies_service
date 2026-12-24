import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioCoupon from "@/components/guest-aio/AioCoupon";
import AioTerms from "@/components/guest-aio/AioTerms";
import AioSlotTaken from "@/components/guest-aio/AioSlotTaken";

// Last screen before payment. No card fields here: payment happens on the payment page.
export default function AioSummary({ texts, terms, quote, fetching, coupon, onCoupon, accepted, onAccept, staffOnly, busy, error, taken, onSend, onPickSlot, onOtherSlot }) {
  const couponError = error?.field === "couponCode" ? error.message : null;
  const locked = !accepted || !quote?.available || fetching || !!busy;
  return (
    <div className="min-w-0 space-y-5">
      {quote?.payOnline === false && texts.complexOrderBanner && (
        <p role="note" className="rounded-2xl border border-border bg-accent p-4 text-sm font-medium text-accent-foreground">{texts.complexOrderBanner}</p>
      )}
      <AioCoupon applied={coupon} onApply={onCoupon} result={quote?.price?.coupon} error={couponError} busy={fetching} />
      <AioTerms terms={terms} points={texts.guestTermsPoints} accepted={accepted} onAccept={onAccept} />
      {taken && <AioSlotTaken taken={taken} onPick={onPickSlot} onOther={onOtherSlot} />}
      {error && !couponError && !taken && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error.message}</p>}
      <Button type="button" disabled={locked} onClick={() => onSend(staffOnly ? "staff" : "pay")} className="h-12 w-full rounded-xl text-base font-semibold">
        {busy === "pay" ? <><Loader2 className="animate-spin" />פותחים את דף התשלום…</>
          : busy === "staff" ? <><Loader2 className="animate-spin" />שולחים לצוות…</>
            : staffOnly ? "שליחה לצוות" : "המשך לתשלום"}
      </Button>
      {!staffOnly && (
        <button type="button" disabled={locked} onClick={() => onSend("staff")} className="block min-h-11 w-full text-center text-sm font-semibold underline underline-offset-4 disabled:opacity-50">
          מעדיפים לא לשלם עכשיו?
        </button>
      )}
    </div>
  );
}