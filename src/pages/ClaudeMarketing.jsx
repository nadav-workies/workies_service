import { useEffect, useState } from "react";
import "@/components/landing/ClaudeMarketing.css";

// DRAFT landing page for the "שיווק עם Claude" evening series (Workies AI).
// Not published and not registered in campaigns.js. The form does not save or send anything yet:
// once approved, wire it to submitCampaignLead (campaign "workies_ai", WorkiesAILead sessions 02-05) and add the campaign entry.

const LOGO_URL = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/35dda667c_wai-logo.webp";

export const SESSIONS = [
  { n: "1", date: "23.12", iso: "2026-12-23", title: "יסודות ותוכן לסושיאל",
    learn: "איך Claude עובד, איך מגדירים לו את העסק (שירותים, קהל, טון) ואיך מנסחים בקשה שמחזירה תוצר שאפשר לפרסם.",
    doo: "כל משתתף בונה פרויקט Claude לעסק שלו וכותב ממנו סדרת פוסטים לפייסבוק, לאינסטגרם וללינקדאין.",
    out: "פרויקט Claude מוגדר לעסק ושבוע תוכן מוכן לפרסום." },
  { n: "2", date: "30.12", iso: "2026-12-30", key: true, title: "וידאו והפצה קבועה",
    learn: "הפקת סרטונים קצרים עם Claude: תסריט, כתוביות וגרסה לכל רשת. חיבור Claude לכלי ההפצה דרך קונקטורים.",
    doo: "כל משתתף מחבר את Claude לכלי הפצה ומתזמן פרסומים לעמודים ולרשתות שלו.",
    out: "לוח הפצה לחודש ותהליך הפצה שרץ באופן קבוע." },
  { n: "3", date: "6.1", iso: "2027-01-06", title: "אוטומציות שמביאות לידים",
    learn: "איך עבודה עם Claude רצה לבד, מה גורם ללקוח להשאיר פרטים, ואיך מגיעים ללקוח הנכון בזמן.",
    doo: "בונים תהליך מהפנייה הראשונה ועד שיחת ההמשך: מענה מיידי, מעקב, שיח עם הלקוח וסגירה.",
    out: "אוטומציה פעילה אחת, מהליד ועד הפולו-אפ." },
  { n: "4", date: "13.1", iso: "2027-01-13", title: "סוכן שיווק אישי",
    learn: "מה סוכן עושה לבד, מה נשאר אצלכם לאישור, ואיך הוא נכנס לשגרה השבועית.",
    doo: "בונים סוכן שמנהל את הקמפיינים ואת השיווק השוטף: תכנון שבועי, תוכן, הפצה ומעקב תוצאות.",
    out: "סוכן שיווק שעובד בשבילכם בשוטף." },
];

const FAQ = [
  ["צריך ידע טכני?", "לא. עובדים צעד אחר צעד על העסק שלכם. צריך מחשב נייד וחשבון Claude פעיל."],
  ["אפשר להגיע רק לחלק מהמפגשים?", "כן. כל מפגש עומד בפני עצמו. מי שמגיע לכל הארבעה יוצא עם מערך שיווק שלם."],
  ["כמה זה עולה?", "פרטי ההשתתפות יעודכנו כאן לפני פתיחת ההרשמה."],
  ["איפה זה?", "Workies, באר שבע. ימי רביעי, 17:00–18:30."],
];

function DraftForm() {
  const [msg, setMsg] = useState("");
  function submit(e) {
    e.preventDefault();
    setMsg("זו טיוטה. ההרשמה עדיין לא פעילה, ושום פרט לא נשמר או נשלח.");
  }
  return (
    <form className="reg" onSubmit={submit} noValidate>
      <h3>שריון מקום</h3>
      <p className="note">ימי רביעי · <bdi dir="ltr">17:00–18:30</bdi> · Workies באר שבע</p>
      <label>שם מלא<input type="text" name="full_name" autoComplete="name" maxLength={100} /></label>
      <label>טלפון<input type="tel" name="phone" inputMode="tel" autoComplete="tel" maxLength={30} /></label>
      <label>אימייל<input type="email" name="email" dir="ltr" autoComplete="email" maxLength={150} /></label>
      <label>שם העסק<input type="text" name="business_name" autoComplete="organization" maxLength={150} /></label>
      <fieldset className="picks">
        <legend>לאילו מפגשים להירשם?</legend>
        {SESSIONS.map((s) => (
          <label className="pick" key={s.n}><input type="checkbox" name="sessions" value={s.iso} defaultChecked />מפגש {s.n} · {s.date} · {s.title}</label>
        ))}
      </fieldset>
      {msg && <p className="msg" role="status">{msg}</p>}
      <button type="submit">שריון מקום</button>
    </form>
  );
}

export default function ClaudeMarketing() {
  useEffect(() => {
    const prev = document.title;
    document.title = "שיווק עם Claude | Workies AI · טיוטה";
    const robots = document.createElement("meta");
    robots.name = "robots"; robots.content = "noindex,nofollow";
    document.head.appendChild(robots);
    return () => { document.title = prev; robots.remove(); };
  }, []);

  return (
    <div className="cmk" dir="rtl" lang="he">
      <div className="draftbar">טיוטה · העמוד לא פורסם וההרשמה לא פעילה</div>
      <header className="top">
        <div className="wrap">
          <img src={LOGO_URL} alt="Workies" width="84" height="28" />
          <a className="btn-sm" href="#register">שריון מקום</a>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <div>
            <p className="kick">סדרת 4 מפגשי ערב · Workies באר שבע</p>
            <h1>שיווק עם <b>Claude</b></h1>
            <p className="lead">לעסקים קטנים וחברות קטנות. ארבעה מפגשים מעשיים, ובסופם אתם יודעים לשווק את העסק עם Claude באופן קבוע: תוכן, וידאו, הפצה, אוטומציות וסוכן שמנהל את השוטף.</p>
            <div className="facts"><span>ימי רביעי</span><span>17:00–18:30</span><span>90 דקות למפגש</span><span>בלי רקע טכני</span></div>
            <a className="cta" href="#register">שריון מקום לסדרה <span aria-hidden="true">←</span></a>
          </div>
          <div className="track" aria-label="מועדי המפגשים">
            <h2>המסלול</h2>
            {SESSIONS.map((s) => (
              <div className={`stop${s.key ? " key" : ""}`} key={s.n}>
                <div className="dt"><b>{s.date}</b><small>רביעי</small></div>
                <div><h3>{s.title}{s.key && <span className="tag">המפגש המרכזי</span>}</h3><p>מפגש {s.n} · 17:00–18:30</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sessions">
        <div className="wrap">
          <h2 className="sec-h">מה קורה בכל מפגש</h2>
          <p className="sec-p">כל מפגש בנוי משלושה חלקים: מה לומדים, מה עושים בחדר על העסק שלכם, ומה לוקחים הביתה.</p>
          <div className="grid">
            {SESSIONS.map((s) => (
              <article className={`card${s.key ? " key" : ""}`} key={s.n}>
                <div className="card-h"><span className="num">{s.n}</span><h3>{s.title}</h3><span className="when">רביעי {s.date} · 17:00–18:30</span></div>
                <div className="rows">
                  <div className="row"><b>לומדים</b><span>{s.learn}</span></div>
                  <div className="row"><b>עושים</b><span>{s.doo}</span></div>
                  <div className="row out"><b>יוצאים עם</b><span>{s.out}</span></div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="register" id="register">
        <div className="wrap">
          <div>
            <h2 className="sec-h">למי זה מתאים</h2>
            <ul className="who-list">
              <li>בעלי עסקים קטנים ועצמאים שמשווקים בעצמם</li>
              <li>מנהלי שיווק ומכירות בחברות קטנות</li>
              <li>מי שרוצה שיווק קבוע בלי צוות גדול ובלי לבזבז שעות</li>
            </ul>
          </div>
          <DraftForm />
        </div>
      </section>

      <section className="host">
        <div className="wrap">
          <h2>מנחה: נדב בנג'ו</h2>
          <p>יותר מ־26 שנה במכירות, שיווק וניהול. מנכ"ל Workies, יועץ אסטרטגי למכירות ושיווק ומגיש הפודקאסט "הגראז'". מלווה מנהלים ובעלי עסקים בהטמעת בינה מלאכותית בעבודה השוטפת.</p>
        </div>
      </section>

      <section className="faq">
        <div className="wrap">
          <h2 className="sec-h">לפני שנרשמים</h2>
          {FAQ.map(([q, a]) => <details className="qa" key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <footer className="foot">
        <div className="wrap"><img src={LOGO_URL} alt="Workies" width="66" height="22" /><span>WORK • MEET • GROW</span></div>
      </footer>
    </div>
  );
}
