import { useState } from "react";
import "@/components/landing/ClaudeMarketing.css";
import WazeIcon from "@/components/landing/WazeIcon";
import { CAMPAIGN, CLAUDE_DOWNLOAD, EVENT, MEDIA, WHATSAPP_URL, loadToken, markCalendar } from "@/lib/claudeEvent";
import { WAZE_URL, downloadIcs, googleCalendarUrl } from "@/lib/eventCalendar";

export default function ClaudeThankYou() {
  const [saved, setSaved] = useState(false);
  const mark = () => { setSaved(true); markCalendar(CAMPAIGN, loadToken()); };
  return <main dir="rtl" lang="he" className="cmk ty">
    <header className="w top"><img src={MEDIA.logo} alt="Workies" /></header>
    <div className="w">
      <section className="tybox">
        <h1>המקום שלכם שמור</h1>
        <p className="tyw"><b>רביעי <span className="n">23.12.2026</span>, <span className="n">17:00–18:30</span></b><br />{EVENT.location}</p>
        <h2>שומרים ביומן ומגיעים</h2>
        <div className="acts">
          <a className="act on" href={googleCalendarUrl(EVENT)} target="_blank" rel="noopener noreferrer" onClick={mark}>הוספה ליומן Google</a>
          <button type="button" className="act" onClick={() => { downloadIcs(EVENT); mark(); }}>יומן Apple / Outlook</button>
          <a className="act wz" href={WAZE_URL} target="_blank" rel="noopener noreferrer"><WazeIcon />ניווט עם Waze</a>
        </div>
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
