import { useEffect, useRef, useState } from "react";
import { MinglingArt, BasicsArt, SkillsArt, CarouselArt, ReelArt, AgentArt } from "@/components/landing/claude/ScheduleArt";

const C = <span className="c">Claude</span>;
const STEPS = [
  ["17:00–17:10", "מינגלינג קצר", "10 דקות", "מתכנסים, מכירים את בעלי העסקים סביב השולחן ומוודאים ש־Claude פתוח במחשב ובטלפון.", MinglingArt],
  ["17:10–17:40", <>יסודות העבודה עם {C}</>, "30 דקות", "מגדירים את העסק פעם אחת: שירותים, קהל וטון. לומדים לכתוב בקשה שמחזירה תוצר שאפשר לעבוד איתו.", BasicsArt],
  ["17:40–18:00", "סקילים", "20 דקות", "מקבלים רשימה מוכנה, מתקינים בחשבון שלכם ומפעילים על העסק. סקיל שומר על אותה איכות בכל פעם.", SkillsArt],
  ["18:00–18:15", "קרוסלה", "15 דקות", "מרעיון אחד לשקפים בשפה של העסק, ומשם לתנועה.", CarouselArt],
  ["18:15–18:30", "סרטון קצר לרשתות", "15 דקות", "מסר, כותרות וקצב. מסכמים, ויוצאים עם משימה: ספריית חומרי גלם למפגש הבא.", ReelArt],
  ["אחרי המפגש", "אפליקציית ליווי עם סוכן", "", "בסוף המפגש מקבלים קישור. נתקעתם בין מפגש למפגש? שואלים את הסוכן וממשיכים לעבוד.", AgentArt],
];

export default function ClaudeSchedule() {
  const [open, setOpen] = useState(-1);
  const section = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;

  // Keep an element where it is on screen while the list above it changes height.
  function hold(el, change) {
    const y = el.getBoundingClientRect().top;
    document.documentElement.style.overflowAnchor = "none";
    change();
    requestAnimationFrame(() => {
      const d = el.getBoundingClientRect().top - y;
      if (d) window.scrollBy({ top: d, behavior: "instant" });
      requestAnimationFrame(() => { document.documentElement.style.overflowAnchor = ""; });
    });
  }

  // Once the section has been scrolled past, close whatever was left open.
  useEffect(() => {
    let idle;
    const onScroll = () => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        const sec = section.current;
        if (sec && openRef.current >= 0 && sec.getBoundingClientRect().bottom < 0) hold(sec.nextElementSibling || sec, () => setOpen(-1));
      }, 160);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { clearTimeout(idle); window.removeEventListener("scroll", onScroll); };
  }, []);

  return <section className="sy s" id="syllabus" ref={section}><div className="w">
    <div className="hd"><h2>הלו״ז: מה עושים ב־90 דקות</h2><p>לוחצים על שלב כדי לפתוח הסבר והמחשה.</p></div>
    <div className="lz">
      {STEPS.map(([time, title, length, text, Art], i) => {
        const on = open === i;
        return <article className={`st${on ? " open on" : ""}`} key={time}>
          <h3><button type="button" aria-expanded={on} aria-controls={`cmk-b${i}`} onClick={e => hold(e.currentTarget, () => setOpen(on ? -1 : i))}>
            <time style={/\d/.test(time) ? undefined : { direction: "rtl" }}>{time}</time><span className="nm">{title}</span><small>{length}</small><i className="pl" aria-hidden="true" />
          </button></h3>
          <div className="bd" id={`cmk-b${i}`}><p>{text}</p><Art /></div>
        </article>;
      })}
    </div>
  </div></section>;
}
