import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GROUPS, ymd } from "@/lib/roomBooking";
import { CARD, TAG, fullDate, shekel } from "@/lib/bookingAdmin";
import CouponForm from "@/components/room-booking/manage/CouponForm";

const today = ymd(new Date());
function couponState(c) {
  if (c.is_active === false) return ["מושבת", "bg-muted text-muted-foreground"];
  if (c.valid_to && c.valid_to < today) return ["הסתיים", "bg-muted text-muted-foreground"];
  if (c.valid_from && c.valid_from > today) return ["עתידי", "bg-blue-100 text-blue-900"];
  return ["פעיל", "bg-emerald-100 text-emerald-800"];
}

export default function CouponsPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["room-admin-coupons"], queryFn: () => base44.entities.BookingCoupon.list({ sort: "-created_date", limit: 200 }) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["room-admin-coupons"] });
  const toggle = async (c) => { await base44.entities.BookingCoupon.update(c.id, { is_active: c.is_active === false }); refresh(); };

  return (
    <div className="space-y-4 max-w-3xl">
      {isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : !data.items.length ? (
        <p className={cn(CARD, "p-8 text-center text-sm text-muted-foreground")}>עדיין אין קופונים. הקופון הראשון נוצר בטופס שלמטה.</p>
      ) : data.items.map((c) => {
        const [label, cls] = couponState(c);
        const range = c.valid_from || c.valid_to ? `${fullDate(c.valid_from) || "מהיום"}–${fullDate(c.valid_to) || "ללא הגבלה"}` : "ללא הגבלת תקופה";
        return (
          <article key={c.id} className={cn(CARD, "p-4 flex flex-wrap items-center justify-between gap-3")}>
            <div className="min-w-0">
              <p className="font-bold tracking-wide" dir="ltr">{c.code}</p>
              <p className="text-sm text-muted-foreground">
                {c.discount_type === "amount" ? `${shekel(c.value)} הנחה` : `${c.value}% הנחה`} · {range} · {GROUPS.find((g) => g.key === c.space_group)?.label || "כל החללים"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={cn(TAG, cls)}>{label}</span>
              <Button variant="outline" className="h-11" onClick={() => toggle(c)}>{c.is_active === false ? "הפעלה" : "השבתה"}</Button>
            </div>
          </article>
        );
      })}
      <CouponForm onSaved={refresh} />
    </div>
  );
}