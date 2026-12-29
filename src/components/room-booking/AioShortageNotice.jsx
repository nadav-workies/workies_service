import { Link } from "react-router-dom";

// For an office client who books through AIO and does not have enough credits.
// AIO's tenant connection takes credits only, so a paid booking and a credit package go through the guest booking for now,
// and the Workies team links them to the client's account.
export default function AioShortageNotice({ message }) {
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm space-y-2" role="alert">
      <p className="font-semibold text-amber-900">{message || "אין מספיק קרדיטים להזמנה הזו."}</p>
      <p className="text-amber-900">אם הקרדיטים של החודש נגמרו ואתם צריכים עוד ישיבות, אפשר לקצר את ההזמנה, או לבחור אחת משתי הדרכים:</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Link to="/book-new" className="flex min-h-11 items-center justify-center rounded-md border border-amber-400 bg-white px-3 text-center font-medium text-amber-950 hover:bg-amber-100">הזמנה בתשלום בכרטיס</Link>
        <Link to="/book-new?view=packages" className="flex min-h-11 items-center justify-center rounded-md bg-blue-600 px-3 text-center font-medium text-white hover:bg-blue-700">רכישת חבילת קרדיטים</Link>
      </div>
      <p className="text-xs text-amber-900">קרדיטים מחבילה נשארים לשנה מיום הרכישה ולא מתאפסים בסוף החודש. בשלב הזה הזמנה בתשלום ורכישת חבילה נרשמות בנפרד מהחשבון שלכם, וצוות Workies משייך אותן אליו.</p>
    </div>
  );
}
