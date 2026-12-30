import { useState } from "react";
import "@/components/landing/ClaudeMarketing.css";
import WazeIcon from "@/components/landing/WazeIcon";
import { CLAUDE_DOWNLOAD, MEDIA, isWaitlisted, loadToken, markCalendar } from "@/lib/claudeEvent";
import { CAMPAIGN, EVENT, METRICOOL_URL, WHATSAPP_URL } from "@/lib/claudeMeeting3";
import { WAZE_URL, calendarLinks } from "@/lib/eventCalendar";

export default function ClaudeMeeting3ThankYou() {
  const [saved, setSaved] = useState(false);
  const [waiting] = useState(isWaitlisted);
  const [cal] = useState(() => calendarLinks(EVENT, CAMPAIGN));
  const mark = () => { setSaved(true); markCalendar(CAMPAIGN, loadToken()); };
  const when = <p className="tyw"><b>{EVENT.day} <span className="n">{EVENT.full}</span>, <span className="n">{EVENT.start}–{EVENT.end}</span></b><br />{EVENT.location}</p>;
  return <main dir="rtl" lang="he" className="cmk ty">
    <header className="w top"><img src={MEDIA.logo} alt="Workies" /></header>
    <div className="w">
      <section className="tybox">
        {waiting ? <>
          <h1>נכנסתם לרשימת ההמתנה</h1>
          <p className="tyw">25 המקומות למפגש נתפסו, והפרטים שלכם נשמרו.</p>
          <h2>מה קורה עכשיו</h2>
          <p>אם יתפנה מקום, נתקשר אליכם ונשלח אישור הרשמה במייל. עד שמתקבל אישור, המקום עוד לא שמור.</p>
          <h2>המפגש</h2>{when}
        </> : <>
          <h1>המקום שלכם שמור</h1>{when}
          <h2>שומרים ביומן ומגיעים</h2>
          <div className="acts">
            <a className="act on big" {...cal.main} onClick={mark}>הוספה ליומן</a>
            <a className="act wz" href={WAZE_URL} target="_blank" rel="noopener noreferrer"><WazeIcon />ניווט עם Waze</a>
          </div>
          <p className="tyn"><a {...cal.other} onClick={mark}>{cal.otherLabel}</a></p>
          {saved && <p className="tyn" role="status">מצוין. נשלח גם תזכורות במייל לקראת המפגש.</p>}
          <h2>שני דברים לסדר לפני המפגש</h2>
          <p>Claude מותקן במחשב ובטלפון, באותו חשבון. וחשבון Metricool חינמי, מחובר לעמודים של העסק.</p>
          <div className="acts" style={{ marginTop: 12 }}>
            <a className="act" href={CLAUDE_DOWNLOAD} target="_blank" rel="noopener noreferrer">הורדת Claude</a>
            <a className="act" href={METRICOOL_URL} target="_blank" rel="noopener noreferrer">פתיחת Metricool</a>
          </div>
        </>}
      </section>
      <a className="wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 0, marginBottom: 40 }}>שאלה לנדב בוואטסאפ</a>
    </div>
  </main>;
}
