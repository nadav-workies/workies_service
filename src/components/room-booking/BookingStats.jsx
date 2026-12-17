import { addDays, dayLabel } from "@/lib/roomBooking";

const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];

function Stat({ label, value, note }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold mt-1 tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground mt-1 truncate">{note}</p>
    </div>
  );
}

export default function BookingStats({ data }) {
  const { me, upcoming, today } = data;
  const next = upcoming[0];
  const soon = upcoming.filter((b) => b.date <= addDays(today, 7)).length;
  // In view-as mode the customer's AIO bookings are not read, so a count of 0 would be wrong.
  const hidden = me.preview && !upcoming.length;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {me.account && <Stat label="קרדיטים זמינים" value={me.account.available} note={`${me.account.balance} חודשיים · ${me.account.prepaid} שנרכשו`} />}
      {me.account && <Stat label="נוצלו החודש" value={me.account.used} note={`קרדיטים בהזמנות של ${MONTHS[+today.slice(5, 7) - 1]}`} />}
      {hidden ? (
        <>
          <Stat label="הזמנות קרובות" value="—" note="בצפייה כמשתמש לא מוצגות הזמנות" />
          <Stat label="הפגישה הבאה" value="—" note="רואים אותן ב-AIO, במסך «יומן אירועים»" />
        </>
      ) : <>
      <Stat label="הזמנות קרובות" value={upcoming.length} note={`מהן ${soon} בשבוע הקרוב`} />
      <Stat
        label="הפגישה הבאה"
        value={next ? `${next.date === today ? "היום" : dayLabel(next.date)} · ${next.start}` : "אין"}
        note={next ? `${next.space_name}${next.title ? ` · ${next.title}` : ""}` : "עוד לא הוזמן חדר"}
      />
      </>}
    </div>
  );
}