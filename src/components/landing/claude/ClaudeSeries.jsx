import { useRef, useState } from "react";

const SESSIONS = [
  ["23.12", "היסודות", ["הגדרת העסק ב־Claude: שירותים, קהל וטון", "סקילים מותקנים בחשבון שלכם", "קרוסלה וסרטון קצר לרשתות", "משימה: ספריית חומרי גלם"], "#FBEDE6", "#062C36"],
  ["30.12", "וידאו והפצה קבועה", ["הגדרת לקוח אידיאלי (ICP)", "ספריית חומרים מחוברת ב־Google Drive", "עריכת וידאו עם Claude, בהדגמה חיה", "סקילים אישיים לעסק", "חיבור הרשתות דרך Metricool"], "#D8F0F1", "#062C36"],
  ["6.1", "אוטומציות", ["הפצה אוטומטית דרך קונקטורים", "מענה אוטומטי לפניות ולתגובות", "מה רץ לבד ומה עובר לאישור שלכם"], "#0B4450", "#fff"],
  ["13.1", "סוכן שיווק", ["מערכת סוכנים אישיים שעובדת עם Base44", "ניהול מענה וכתיבת תגובות", "תובנות מהנתונים לפעולה הבאה"], "#062C36", "#fff"],
];

export default function ClaudeSeries({ slot }) {
  const track = useRef(null);
  const [cur, setCur] = useState(0);
  const step = () => track.current.children[0].offsetWidth + 20;
  function go(i) {
    const n = (i + SESSIONS.length) % SESSIONS.length;
    const calm = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    track.current.scrollTo({ left: -n * step(), behavior: calm ? "auto" : "smooth" });
  }
  return <section className="nx s" id="series"><div className="w">
    <div className="nxh"><h2>התוכנית לארבעת המפגשים</h2><div className="ar">
      <button type="button" aria-label="המפגש הקודם" onClick={() => go(cur - 1)}>→</button><button type="button" aria-label="המפגש הבא" onClick={() => go(cur + 1)}>←</button>
    </div></div>
    <div className="tabs">{SESSIONS.map((s, i) => <button type="button" key={s[0]} aria-pressed={cur === i} onClick={() => go(i)}>מפגש {i + 1}</button>)}</div>
    <div className="trk" ref={track} tabIndex={0} aria-label="תוכנית המפגשים" onScroll={() => setCur(Math.min(3, Math.round(Math.abs(track.current.scrollLeft) / step())))}>
      {SESSIONS.map(([date, title, items, background, color], i) => <article key={date} style={{ background, color }}>
        <div><small>מפגש {i + 1}, {i ? "רביעי" : slot.day} 17:00</small><b className="d n">{i ? date : slot.short}</b><h3>{title}</h3></div>
        <ul>{items.map(x => <li key={x}>{x}</li>)}</ul>
      </article>)}
    </div>
  </div></section>;
}
