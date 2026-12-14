import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, LogOut, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import BookShell from "@/components/guest-booking/BookShell";
import GuestBookingCard from "@/components/guest-booking/GuestBookingCard";
import GuestTicketDialog from "@/components/guest-booking/GuestTicketDialog";
import { guestApi, asPreview } from "@/lib/guestBooking";
import { viewAsGuest } from "@/lib/viewAs";
import BookingEmailsToggle from "@/components/room-booking/BookingEmailsToggle";

const OPEN = ["awaiting_payment", "quote_requested", "quote_sent", "paid_pending_approval", "confirmed"];

// Personal area of an occasional customer: only their own room bookings and service calls.
export default function GuestArea() {
  const [tab, setTab] = useState("upcoming");
  const [ticketFor, setTicketFor] = useState(null);
  const account = useQuery({ queryKey: ["guest-account", "join"], queryFn: () => guestApi("account", { join: !viewAsGuest() }).then(asPreview) });
  const mine = useQuery({ queryKey: ["guest-mine"], queryFn: () => guestApi("mine"), enabled: !!account.data?.guest });

  if (account.isLoading || (account.data?.guest && mine.isLoading)) return <BookShell><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></BookShell>;
  if (account.error || mine.error) return <BookShell><p role="alert" className="py-16 text-center text-destructive">{(account.error || mine.error).message}</p></BookShell>;
  // Office customers and staff use the building calendar.
  if (!account.data.guest) return <Navigate to="/room-booking" replace />;

  const { bookings, tickets, today } = mine.data;
  const upcoming = bookings.filter((b) => b.date >= today && OPEN.includes(b.status)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const past = bookings.filter((b) => !upcoming.includes(b));
  const list = tab === "upcoming" ? upcoming : past;
  const name = (account.data.profile?.name || "").split(" ")[0];
  const tabBtn = (id, label, n) => (
    <button type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
      className={cn("h-10 flex-1 rounded-lg text-sm font-semibold transition", tab === id ? "bg-card shadow-sm" : "text-muted-foreground")}>{label} · {n}</button>
  );

  return (
    <BookShell>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">{name ? `שלום, ${name}` : "ההזמנות שלי"}</h1>
          <p className="mt-1 truncate text-sm text-muted-foreground" dir="ltr">{account.data.email}</p>
        </div>
        <button type="button" onClick={() => base44.auth.logout("/book")} className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm text-muted-foreground hover:bg-muted"><LogOut className="h-4 w-4" />יציאה</button>
      </div>
      <Button asChild className="mt-5 h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-8"><Link to="/book"><Plus />הזמנת חדר</Link></Button>
      {!viewAsGuest() && <BookingEmailsToggle className="mt-4" />}

      <section className="mt-6 space-y-3" aria-label="ההזמנות שלי">
        <div className="flex gap-1 rounded-xl bg-muted p-1 sm:max-w-sm">{tabBtn("upcoming", "קרובות", upcoming.length)}{tabBtn("past", "היסטוריה", past.length)}</div>
        {list.length
          ? <div className="grid gap-3 lg:grid-cols-2">{list.map((b) => <GuestBookingCard key={b.token} booking={b} upcoming={tab === "upcoming"} onTicket={setTicketFor} />)}</div>
          : <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{tab === "upcoming" ? "אין הזמנות קרובות. אפשר להזמין חדר בלחיצה למעלה." : "עוד אין הזמנות קודמות."}</p>}
      </section>

      {tickets.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="text-lg font-bold">קריאות השירות שלי</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {tickets.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-3 p-4 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold">{t.room_label}</p>
                  <p className="mt-0.5 line-clamp-2 text-muted-foreground">{t.issue_description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{t.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ticketFor && (
        <GuestTicketDialog booking={ticketFor} bookings={upcoming.filter((b) => b.can_ticket)} account={account.data} onClose={() => setTicketFor(null)}
          onDone={(t) => { setTicketFor(null); mine.refetch(); toast({ title: "הקריאה נפתחה", description: `מספר קריאה ${t.ticket_number}. הצוות יטפל בה בהקדם.` }); }} />
      )}
    </BookShell>
  );
}