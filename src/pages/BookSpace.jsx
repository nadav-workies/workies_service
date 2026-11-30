import { useState } from "react";
import BookShell from "@/components/guest-booking/BookShell";
import WhenStep from "@/components/guest-booking/WhenStep";
import SpaceCard from "@/components/guest-booking/SpaceCard";

const STEPS = ["מתי", "חלל", "תוספות", "פרטים ותשלום"];
// נתוני דוגמה זמניים עד לחיבור הקטלוג
const SAMPLE = [
  { id: "s1", name: "חדר ישיבות 28", capacity: 8, base_price: 160, pricing_model: "hourly", min_minutes: 60, amenities: ["מסך", "לוח מחיק", "Wi-Fi"] },
  { id: "s2", name: "משרד יומי", capacity: 3, base_price: 425, pricing_model: "daily", min_minutes: 60, amenities: ["Wi-Fi", "קפה"] },
  { id: "s3", name: "Eventor", capacity: 60, base_price: 1800, pricing_model: "package", min_minutes: 60, requires_quote: true, amenities: ["הגברה", "מקרן"] },
];

export default function BookSpace() {
  const [when, setWhen] = useState({ date: "", start: "09:00", minutes: 120, people: 4 });
  const [shown, setShown] = useState(false);
  return (
    <BookShell steps={STEPS} current={shown ? 1 : 0}>
      <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">מתי נוח לך?</h1>
      <p className="mb-6 mt-2 text-muted-foreground">בוחרים מועד ומספר משתתפים, ורואים מיד אילו חללים פנויים.</p>
      <WhenStep value={when} onChange={setWhen} onSubmit={() => setShown(true)} />
      {shown && (
        <section className="mt-8">
          <p className="mb-3 text-xs text-muted-foreground">נתוני דוגמה</p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{SAMPLE.map((s) => <SpaceCard key={s.id} space={s} onSelect={() => {}} />)}</div>
        </section>
      )}
    </BookShell>
  );
}