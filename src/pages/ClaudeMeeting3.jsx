import { useEffect, useRef } from "react";
import "@/components/landing/ClaudeMarketing.css";
import "@/components/landing/claude/ClaudeMeeting3.css";
import useLandingImages from "@/hooks/useLandingImages";
import useSeats from "@/hooks/useSeats";
import CampaignValidityGate from "@/components/landing/CampaignValidityGate";
import ClaudeMeeting3Form from "@/components/landing/claude/ClaudeMeeting3Form";
import { PageImage } from "@/components/landing/claude/ClaudeMedia";
import { MEDIA } from "@/lib/claudeEvent";
import { CAMPAIGN, EVENT, WHATSAPP_URL } from "@/lib/claudeMeeting3";

const TOPICS = [
  ["לוח תכנון ב־Metricool", "מחברים את Claude ל־Metricool ורואים את השבוע במקום אחד: מה עולה, איפה ומתי."],
  ["הפצה אוטומטית", "התוכן שהכנתם עובר ללוח עם טקסט, תמונה ושעה. אתם עוברים ומאשרים, והוא עולה במועד."],
  ["מענה אוטומטי לפניות", "לקוח כתב? הוא מקבל תשובה בשפה של העסק. מגדירים מה נענה לבד ומה עובר אליכם."],
];
const FLOW = [["אתם", "מעלים חומר מהעסק"], ["Claude", "מכין פוסט, טקסט ומועד"], ["אתם", "עוברים ומאשרים"], ["Metricool", "מפרסם בזמן"]];
const BRING = [
  "מחשב נייד טעון, ו־Claude מותקן באותו חשבון גם בטלפון",
  "חשבון Metricool חינמי, מחובר לעמוד העסקי שלכם",
  "כמה פוסטים או סרטונים מוכנים. מה שיצרתם במפגשים הקודמים מתאים",
  "שלוש שאלות שלקוחות שואלים אתכם שוב ושוב",
];

const When = () => <>{EVENT.day} <span className="n">{EVENT.short}</span>, <span className="n">{EVENT.start}</span></>;

export default function ClaudeMeeting3() {
  const { full, left } = useSeats(CAMPAIGN);
  const editor = useLandingImages(CAMPAIGN);
  const root = useRef(null), probe = useRef(null);
  useEffect(() => { document.title = "שיווק עם Claude #3: אוטומציות | Workies"; }, []);
  // Phones can enlarge all text; --z lets headlines and buttons keep their lines (see ClaudeMarketing.css).
  useEffect(() => {
    const fit = () => root.current?.style.setProperty("--z", Math.min(1.8, Math.max(1, probe.current.offsetHeight / 100)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const seats = left === 1 ? "נותר מקום אחרון" : left ? `נותרו ${left} מקומות` : "";
  const cta = <a className="btn" href="#register"><span className="ct">{full ? "הצטרפות לרשימת ההמתנה" : "שמירת מקום"}{seats && <small>{seats}</small>}</span></a>;

  return <div className="cmk m3" dir="rtl" lang="he" ref={root}>
    <span className="probe" ref={probe} aria-hidden="true">א</span>
    {editor.canEdit && <p className="adm">מצב עריכה: לחיצה על תמונה מחליפה אותה</p>}
    {editor.needsLogin && <p className="adm">כדי לערוך את העמוד יש להתחבר כאדמין · <button type="button" onClick={editor.login}>התחברות</button></p>}

    <section className="hero">
      <div className="vis"><PageImage editor={editor} slot="hero" fallback={MEDIA.hero} mobile={MEDIA.heroMobile} className="ph" alt="אנשי עסקים יושבים סביב שולחנות עם מחשבים ומשוחחים" width="1672" height="941" /></div>
      <div className="w"><header className="top"><img src={MEDIA.logo} alt="Workies" /></header>
        <div className="tx">
          <span className="kk">סדנה מעשית לעסקים</span>
          <h1>שיווק<br /><span style={{ whiteSpace: "nowrap" }}>עם <span className="c">Claude</span> <span className="n num">#3</span></span></h1>
          <p className="sub">אוטומציות: הכלים עובדים ביניהם</p>
          <ul className="fx"><li><span><b>במימון מלא של Workies</b>, <span className="ib">בהרשמה מראש</span></span></li><li><span><b>מספר המקומות מוגבל</b>, <span className="ib">עד 25 משתתפים</span></span></li></ul>
          {cta}
          <p className="when"><span className="ib"><When />,</span> <span className="ib">Workies באר שבע</span></p>
        </div></div>
    </section>

    <section className="s"><div className="w">
      <h2>שלושה דברים שמחברים במפגש</h2>
      <ol className="tp">{TOPICS.map(([t, d], i) => <li key={t}><b className="no" aria-hidden="true">{i + 1}</b><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
    </div></section>

    <section className="fl s"><div className="w">
      <h2>התוכן מתקדם לבד. ההחלטה נשארת אצלכם</h2>
      <ol className="flow">{FLOW.map(([who, what], i) => <li key={what} className={who === "אתם" ? "me" : ""} style={{ "--i": i }}><small>{who}</small><b>{what}</b></li>)}</ol>
    </div></section>

    <section className="pre s"><div className="w"><h2>מה מביאים</h2><ul>
      {BRING.map(x => <li key={x}><svg viewBox="0 0 26 26" fill="none" stroke="#D97757" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14l6 6L22 7" /></svg><span>{x}</span></li>)}
    </ul></div></section>

    <section className="cta"><div className="w"><div><h2>חצי שעה של תרגול ושאלות, כל יום שני</h2><p>ימי שני ב־<span className="n">17:00</span>, ב־Workies או בזום. מגיעים עם מה שנתקע וממשיכים לעבוד.</p></div></div></section>

    <section className="reg s" id="register"><div className="w">
      <div><h2>{full ? "נרשמים לרשימת ההמתנה" : "שומרים מקום למפגש 3"}</h2>
        <p className="i"><b>{EVENT.day} <span className="n">{EVENT.full}</span>, <span className="n">{EVENT.start}–{EVENT.end}</span></b><br />{EVENT.location}. חניה חינם.</p>
        <div className="who"><PageImage editor={editor} slot="speaker" fallback={MEDIA.nadav} alt="נדב בנג'ו" loading="lazy" /><div><b>נדב בנג'ו</b><span>יזם, מנכ״ל Workies, מומחה לפיתוח עסקי משולב&nbsp;AI</span></div></div>
        <p className="i"><b>במימון מלא של Workies.</b> בהרשמה מראש בלבד, עד 25 משתתפים.</p>
        <a className="wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">שאלה לנדב בוואטסאפ</a>
      </div>
      <div className="box"><CampaignValidityGate campaign={CAMPAIGN}><ClaudeMeeting3Form full={full} /></CampaignValidityGate></div>
    </div></section>

    <footer className="foot"><div className="w"><img src={MEDIA.logo} alt="Workies" /><span className="n">WORK • MEET • GROW</span><span>Claude הוא מוצר של Anthropic. הסדנה עצמאית ואינה מטעמה.</span></div></footer>
  </div>;
}
