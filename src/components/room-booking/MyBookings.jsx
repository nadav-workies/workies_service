import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { STATUS, bookingApi, dayLabel, timeRange } from "@/lib/roomBooking";
import MyBookingCard from "@/components/room-booking/MyBookingCard";

// In view-as mode the customer's AIO bookings are not read, so an empty list does not mean they have none.
export const PREVIEW_NOTE = "בצפייה כמשתמש לא מוצגות הזמנות. את ההזמנות של הלקוח רואים ב-AIO, במסך «יומן אירועים».";

export default function MyBookings({ data, onShow, onOpen }) {
  const [tab, setTab] = useState("upcoming");
  const history = useQuery({ queryKey: ["room-history", data.me.preview ? data.me.account?.id : "me"], queryFn: () => bookingApi("history"), enabled: tab === "history" });
  const rows = tab === "upcoming" ? data.upcoming : history.data?.items || [];
  const color = (id) => data.spaces.find((s) => s.id === id)?.color;
  // AIO keeps no subject, so the column shows only when a booking in the list has one.
  const showTitle = rows.some((b) => b.title || b.series_id);

  return (
    <section className="rounded-2xl bg-card border border-border overflow-hidden" aria-label="ההזמנות שלי">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <h2 className="text-lg font-bold">ההזמנות שלי</h2>
        <div className="inline-flex rounded-lg border border-input overflow-hidden" role="tablist">
          {[["upcoming", "קרובות"], ["history", data.aio ? "הזמנות עבר" : "עבר ובוטלו"]].map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={cn("h-10 px-4 text-sm font-medium", tab === key ? "bg-foreground text-background" : "bg-card text-muted-foreground")}>{label}</button>
          ))}
        </div>
      </div>
      {tab === "history" && history.isLoading ? (
        <p className="px-4 pb-5 text-sm text-muted-foreground">טוען…</p>
      ) : !rows.length ? (
        <p className="px-4 pb-5 text-sm text-muted-foreground">{data.me.preview ? PREVIEW_NOTE : tab === "upcoming" ? "אין הזמנות קרובות. בוחרים שעה פנויה ביומן למטה." : "אין הזמנות קודמות."}</p>
      ) : (
        <>
        <ul className="sm:hidden divide-y divide-border border-t border-border">
          {rows.map((b) => <MyBookingCard key={b.id} b={b} today={data.today} color={color(b.space_id)} upcoming={tab === "upcoming"} onShow={onShow} onOpen={onOpen} />)}
        </ul>
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-xs text-muted-foreground border-y border-border">
                {["תאריך", "שעות", "חדר", showTitle && "נושא", "קרדיטים", "סטטוס", ""].filter((h) => h !== false).map((h, i) => <th key={i} className="text-start font-normal px-4 py-2">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-semibold whitespace-nowrap">{dayLabel(b.date)}{b.date === data.today ? " · היום" : ""}</td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">{b.unit === "day" ? "יום שלם" : timeRange(b.start, b.end)}</td>
                  <td className="px-4 py-3 whitespace-nowrap"><span className="inline-block w-2.5 h-2.5 rounded-full me-2 bg-muted-foreground" style={{ background: color(b.space_id) }} />{b.space_name}</td>
                  {showTitle && <td className="px-4 py-3 text-muted-foreground">{b.title || "—"}{b.series_id ? ` · סדרה ${b.series_index}/${b.series_count}` : ""}</td>}
                  <td className="px-4 py-3 tabular-nums">{b.credits || "—"}</td>
                  <td className="px-4 py-3"><span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", STATUS[b.status]?.cls)}>{STATUS[b.status]?.label}</span></td>
                  <td className="px-4 py-3 whitespace-nowrap text-end">
                    <button className="font-semibold underline px-2 py-2" onClick={() => onShow(b)}>הצג ביומן</button>
                    {tab === "upcoming" && <button className="font-semibold underline px-2 py-2" onClick={() => onOpen(b)}>פרטים ושינוי</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}