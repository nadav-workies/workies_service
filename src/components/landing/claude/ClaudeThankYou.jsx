import { useState } from "react";
import "@/components/landing/ClaudeMarketing.css";
import WazeIcon from "@/components/landing/WazeIcon";
import { CAMPAIGN, CLAUDE_DOWNLOAD, EVENT, MEDIA, SLOTS, WHATSAPP_URL, isWaitlisted, loadSlot, loadToken, markCalendar } from "@/lib/claudeEvent";
import { WAZE_URL, calendarLinks } from "@/lib/eventCalendar";

export default function ClaudeThankYou() {
  const [event] = useState(() => ({ ...EVENT, ...SLOTS[loadSlot()] }));
  const [saved, setSaved] = useState(false);
  const [cal] = useState(() => calendarLinks(event, CAMPAIGN));
  const [waiting] = useState(isWaitlisted);
  const mark = () => { setSaved(true); markCalendar(CAMPAIGN, loadToken()); };
  if (waiting) return <main dir="rtl" lang="he" className="cmk ty">
    <header className="w top"><img src={MEDIA.logo} alt="Workies" /></header>
    <div className="w">
      <section className="tybox">
        <h1>נכנסתם לרשימת ההמתנה</h1>
        <p className="tyw">{event.slot ? "המקומות בשני המועדים נתפסו" : "כל 25 המקומות למפגש הראשון נתפסו"}, והפרטים שלכם נשמרו ברשימת ההמתנה.</p>
        <h2>מה קורה עכשיו</h2>
        <p>אם יתפנה מקום, נתקשר אליכם ונשלח אישור הרשמה במייל. {event.slot ? "נעדכן גם כשתיפתח ההרשמה למפגש הבא." : "אם ייפתח מועד נוסף, נעדכן אתכם במייל."} עד שמתקבל אישור, המקום עוד לא שמור.</p>
        <p className="tyn">המפגש: {event.day} <span className="n">{event.short}.2026</span>, <span className="n">{event.start}–{event.end}</span>, {EVENT.location}</p>
      </section>
      <a className="wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 0, marginBottom: 40 }}>שאלה לנדב בוואטסאפ</a>
    </div>
  </main>;
  return <main dir="rtl" lang="he" className="cmk ty">
    <header className="w top"><img src={MEDIA.logo} alt="Workies" /></header>
    <div className="w">
      <section className="tybox">
        <h1>{event.slot ? "המקום שלכם שמור ל־28.12" : "המקום שלכם שמור"}</h1>
        <p className="tyw"><b>{event.day} <span className="n">{event.short}.2026</span>, <span className="n">{event.start}–{event.end}</span></b><br />{EVENT.location}</p>
        <h2>שומרים ביומן ומגיעים</h2>
        <div className="acts">
          <a className="act on big" {...cal.main} onClick={mark}>הוספה ליומן</a>
          <a className="act wz" href={WAZE_URL} target="_blank" rel="noopener noreferrer"><WazeIcon />ניווט עם Waze</a>
        </div>
        <p className="tyn"><a {...cal.other} onClick={mark}>{cal.otherLabel}</a></p>
        {saved && <p className="tyn" role="status">מצוין. נשלח גם תזכורות במייל לקראת המפגש.</p>}
        <h2>לפני המפגש מתקינים את Claude</h2>
        <p>במחשב ובטלפון, עם אותו חשבון.</p>
        <div className="acts" style={{ marginTop: 12 }}>
          <a className="act" href={CLAUDE_DOWNLOAD} target="_blank" rel="noopener noreferrer">הורדה למחשב</a>
          <a className="act" href={CLAUDE_DOWNLOAD} target="_blank" rel="noopener noreferrer">הורדה לטלפון</a>
        </div>
        <p className="tyn">אישור ההרשמה וכל הקישורים נשלחים גם למייל.</p>
      </section>
      <a className="wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 0, marginBottom: 40 }}>שאלה לנדב בוואטסאפ</a>
    </div>
  </main>;
}
