import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD, normName } from "@/lib/roomBooking";

const TABS = [["pending", "ממתינות"], ["approved", "אושרו"], ["rejected", "נדחו"]];

// Customers come from the customer cards; the booking account is found or created on approval.
async function accountFor(customer, allAccounts) {
  const key = normName(customer.customer_name);
  const found = allAccounts.find((a) => (a.name_key || normName(a.name)) === key);
  if (found) {
    if (found.is_active === false) await base44.entities.BookingAccount.update(found.id, { is_active: true });
    return found;
  }
  return base44.entities.BookingAccount.create({
    name: customer.customer_name, name_key: key, room_number: customer.room_number || "", monthly_credits: 0, is_active: true,
  });
}

function LinkCard({ m, accounts, customers, user, onSaved }) {
  const text = normName(m.requested_text);
  const guess = text && customers.find((c) => normName(c.customer_name).includes(text) || c.room_number === text);
  const [customerId, setCustomerId] = useState(guess?.id || "");
  const [reason, setReason] = useState("");
  const save = async (patch, message) => {
    await base44.entities.BookingMember.update(m.id, { ...patch, decided_by: user.full_name, decided_at: new Date().toISOString() });
    toast({ title: message });
    onSaved();
  };
  const approve = async () => {
    const account = await accountFor(customers.find((c) => c.id === customerId), accounts);
    await save({ status: "approved", account_id: account.id, account_name: account.name, reason: "" }, "השיוך אושר");
  };

  return (
    <article className="rounded-2xl bg-card border border-border p-4 space-y-3">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <p className="font-bold">{m.user_name || m.user_email}</p>
          <p className="text-sm text-muted-foreground">{m.user_email} · {format(new Date(m.created_date), "dd.MM.yyyy HH:mm")} · {m.source === "auto" ? "זוהה אוטומטית ממאגר הלקוחות" : "בקשת שיוך"}</p>
        </div>
        {m.source !== "auto" && (
          <div className="text-sm">
            <p className="text-muted-foreground">ביקש/ה שיוך ל</p>
            <p className="font-bold">{m.requested_text}</p>
            {m.verified_at && <p className="text-emerald-800">אומת/ה בקוד למייל {m.verified_email} · {m.verified_source === "aio" ? "נמצא ב-AIO" : "נמצא בכרטיסי הלקוח"}</p>}
            {guess && m.status === "pending" && <p className="text-emerald-800">התאמה אפשרית: {guess.name}</p>}
          </div>
        )}
      </div>
      {m.status === "pending" && (
        <div className="grid sm:grid-cols-2 gap-2 pt-3 border-t border-border">
          <div className="flex gap-2">
            <label htmlFor={`acc-${m.id}`} className="sr-only">שיוך ללקוח</label>
            <select id={`acc-${m.id}`} className={FIELD} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">בחירת לקוח…</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.customer_name}{c.room_number ? ` · משרד ${c.room_number}` : ""}</option>)}
            </select>
            <Button className="h-11 shrink-0" disabled={!customerId} onClick={approve}>אישור שיוך</Button>
          </div>
          <div className="flex gap-2">
            <label htmlFor={`rs-${m.id}`} className="sr-only">סיבת דחייה</label>
            <input id={`rs-${m.id}`} className={FIELD} placeholder="סיבת דחייה (לא חובה)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
            <Button variant="outline" className="h-11 shrink-0" onClick={() => save({ status: "rejected", reason }, "הבקשה נדחתה")}>דחייה</Button>
          </div>
        </div>
      )}
      {m.status === "approved" && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border text-sm">
          <span>משויך ל: <b>{m.account_name}</b></span>
          <Button variant="outline" className="h-11" onClick={() => save({ status: "rejected", reason: "השיוך הוסר על ידי הצוות" }, "השיוך הוסר")}>הסרת שיוך</Button>
        </div>
      )}
      {m.status === "rejected" && m.reason && <p className="text-sm text-muted-foreground pt-3 border-t border-border">{m.reason}</p>}
    </article>
  );
}

export default function ManageLinks({ user }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("pending");
  const list = useQuery({ queryKey: ["room-admin-links", tab], queryFn: () => base44.entities.BookingMember.filter({ status: tab }, { sort: "-created_date", limit: 100 }) });
  const accounts = useQuery({ queryKey: ["room-admin-accounts"], queryFn: () => base44.entities.BookingAccount.list({ sort: "name", limit: 500 }) });
  const tenants = useQuery({ queryKey: ["room-admin-tenants"], queryFn: () => base44.entities.RoomTenant.filter({ customer_status: { $ne: "archived" } }, { sort: "customer_name", limit: 500 }) });
  const seen = new Set();
  const customers = (tenants.data?.items || []).filter((t) => t.customer_name && !seen.has(normName(t.customer_name)) && seen.add(normName(t.customer_name)));
  const allAccounts = accounts.data?.items || [];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">מי שכתובת המייל שלו מופיעה במאגר הלקוחות משויך אוטומטית. כל השאר שולחים בקשה, ומזמינים על חשבון הקרדיטים של הלקוח רק אחרי אישור כאן.</p>
      <div className="inline-flex rounded-lg border border-input overflow-hidden" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={cn("h-11 px-5 text-sm font-medium", tab === key ? "bg-foreground text-background" : "bg-card text-muted-foreground")}>{label}</button>
        ))}
      </div>
      {list.isLoading || accounts.isLoading || tenants.isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : !list.data.items.length ? (
        <p className="rounded-2xl bg-card border border-border p-8 text-center text-sm text-muted-foreground">אין בקשות להצגה.</p>
      ) : list.data.items.map((m) => (
        <LinkCard key={m.id} m={m} accounts={allAccounts} customers={customers} user={user} onSaved={() => qc.invalidateQueries({ queryKey: ["room-admin-links"] })} />
      ))}
    </div>
  );
}