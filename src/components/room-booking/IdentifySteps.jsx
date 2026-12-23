import { Fragment } from "react";
import { UserCheck, MailCheck, CalendarCheck, ArrowDown, ArrowLeft } from "lucide-react";

// The three identification steps, shown before the identification box to a customer who has not identified yet.
// The code always goes to email (never to the phone), so that step is the one that stands out.
const STEPS = [
  { icon: UserCheck, title: "מזדהים עם המייל או הטלפון", text: "אלה שמעודכנים אצלנו בכרטיס הלקוח של המשרד." },
  { icon: MailCheck, title: "קוד האימות נשלח למייל", text: "גם כשמזדהים עם טלפון, הקוד מגיע למייל ולא ב־SMS או בוואטסאפ.", strong: true },
  { icon: CalendarCheck, title: "מזינים את הקוד ומזמינים", text: "היומן, החדרים והשעות הפנויות נפתחים מיד." },
];

export default function IdentifySteps() {
  return (
    <section className="rounded-2xl border-2 border-blue-200 bg-blue-50 p-4 md:p-5 text-blue-950" aria-label="איך מזמינים חדר">
      <h2 className="text-lg md:text-xl font-bold">לפני שמזמינים חדר: הזדהות בשלושה צעדים</h2>
      <ol className="mt-4 flex flex-col md:flex-row md:items-stretch gap-1 md:gap-2">
        {STEPS.map((s, i) => (
          <Fragment key={s.title}>
            <li className={`flex md:flex-1 items-start gap-3 rounded-xl p-3 md:p-4 ${s.strong ? "bg-amber-100 border-2 border-amber-400 text-amber-950" : "bg-white border border-blue-200"}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-base font-bold ${s.strong ? "bg-amber-500 text-white" : "bg-blue-600 text-white"}`} aria-hidden="true">{i + 1}</span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-bold text-base"><s.icon className="h-5 w-5 shrink-0" aria-hidden="true" />{s.title}</p>
                <p className={`text-sm mt-0.5 ${s.strong ? "font-semibold" : "text-blue-900/80"}`}>{s.text}</p>
              </div>
            </li>
            {i < STEPS.length - 1 && (
              <li aria-hidden="true" className="flex justify-center items-center text-blue-600">
                <ArrowDown className="h-8 w-8 md:hidden" strokeWidth={3} />
                <ArrowLeft className="hidden md:block h-8 w-8" strokeWidth={3} />
              </li>
            )}
          </Fragment>
        ))}
      </ol>
    </section>
  );
}
