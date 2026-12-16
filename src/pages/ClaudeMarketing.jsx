import { useEffect, useRef, useState } from "react";
import "@/components/landing/ClaudeMarketing.css";
import useLandingImages from "@/hooks/useLandingImages";
import useSeats, { seatsText } from "@/hooks/useSeats";
import CampaignValidityGate from "@/components/landing/CampaignValidityGate";
import ClaudeSchedule from "@/components/landing/claude/ClaudeSchedule";
import ClaudeSeries from "@/components/landing/claude/ClaudeSeries";
import ClaudeMarketingForm from "@/components/landing/claude/ClaudeMarketingForm";
import { AutoVideo, DemoFilm, PageImage } from "@/components/landing/claude/ClaudeMedia";
import { CAMPAIGN, MEDIA, SLOTS, WHATSAPP_URL } from "@/lib/claudeEvent";

const BRING = ["Claude על המחשב ועל הטלפון, באותו חשבון. קישור להתקנה נשלח לכל מי שנרשם", "מחשב נייד טעון, לוגו, וכמה תמונות או פוסטים של העסק", "לא צריך ידע קודם ב־Claude. כן צריך היכרות בסיסית עם תוכן ברשת"];

function Countdown({ date }) {
  const day = d => Date.parse(d.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" }));
  const left = Math.round((Date.parse(date) - day(new Date())) / 864e5);
  return <p>{left > 1 ? <>עוד <b>{left} ימים</b> למפגש</> : left === 1 ? <b>המפגש מחר</b> : left === 0 ? <b>המפגש היום</b> : null}</p>;
}

// Phones can enlarge all text; --z lets headlines and buttons keep their lines (see ClaudeMarketing.css).
function useTextZoom(root, probe) {
  useEffect(() => {
    const fit = () => root.current?.style.setProperty("--z", Math.min(1.8, Math.max(1, probe.current.offsetHeight / 100)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [root, probe]);
}

// The sticky button shows only between the hero and the registration form.
function useStickyBar(hero, register) {
  const [seen, setSeen] = useState({ hero: true, register: false });
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => setSeen(s => ({ ...s, [e.target === hero.current ? "hero" : "register"]: e.isIntersecting }))));
    io.observe(hero.current);
    io.observe(register.current);
    return () => io.disconnect();
  }, [hero, register]);
  return !seen.hero && !seen.register;
}

// Button text with the seats note under it, when there is one.
function Cta({ seats, children }) {
  const note = seatsText(seats);
  return <span className="ct">{seats.full ? "הצטרפות לרשימת ההמתנה" : children}{note && <small>{note}</small>}</span>;
}

// The dates, once the first one is sold out. The second appears only after the server opened it.
function Slots({ slot, full }) {
  return <ul className="slots" aria-label="מועדים">
    {SLOTS.slice(0, slot + 1).map((x, i) => {
      const closed = full || i < slot;
      const text = <>{x.day} <span className="n">{x.short}</span></>;
      return <li key={x.date} className={closed ? "off" : "on"}>{closed ? <s>{text}</s> : <b>{text}, <span className="n">{x.start}</span></b>}{closed ? <em>ההרשמה מלאה</em> : <span>מועד נוסף</span>}</li>;
    })}
  </ul>;
}

export default function ClaudeMarketing() {
  const seats = useSeats(CAMPAIGN);
  const second = seats.slot === 1;
  const sold = second || seats.full;
  const slot = SLOTS[seats.slot];
  const editor = useLandingImages(CAMPAIGN);
  const root = useRef(null), probe = useRef(null), hero = useRef(null), register = useRef(null);
  useTextZoom(root, probe);
  const bar = useStickyBar(hero, register);
  useEffect(() => { document.title = "שיווק עם Claude | סדנה מעשית לעסקים | Workies"; }, []);

  return <div className="cmk" dir="rtl" lang="he" ref={root}>
    <span className="probe" ref={probe} aria-hidden="true">א</span>
    {editor.canEdit && <p className="adm">מצב עריכה: לחיצה על תמונה מחליפה אותה</p>}
    {editor.needsLogin && <p className="adm">כדי לערוך את העמוד יש להתחבר כאדמין · <button type="button" onClick={editor.login}>התחברות</button></p>}

    <section className="hero" ref={hero}>
      <div className="vis"><PageImage editor={editor} slot="hero" fallback={MEDIA.hero} mobile={MEDIA.heroMobile} className="ph" alt="אנשי עסקים יושבים סביב שולחנות עם מחשבים ומשוחחים" width="1672" height="941" /></div>
      <div className="w"><header className="top"><img src={MEDIA.logo} alt="Workies" /></header>
        <div className="tx"><span className="kk">סדנה מעשית לעסקים</span><h1>שיווק<br /><span style={{ whiteSpace: "nowrap" }}>עם <span className="c">Claude</span></span></h1>
          <p className="sub">{sold ? "המפגש הראשון, במימון מלא של Workies" : "סדרת מפגשי הכשרה לשיווק עם Claude"}</p>
          {sold ? <Slots slot={seats.slot} full={seats.full} /> : <ul className="fx"><li><span><b>במימון מלא של Workies</b>, <span className="ib">בהרשמה מראש</span></span></li><li><span><b>מספר המקומות מוגבל</b>, <span className="ib">עד 25 משתתפים</span></span></li></ul>}
          <a className="btn" href="#register"><Cta seats={seats}>{second ? "הרשמה למועד הנוסף, 28.12" : "הרשמה למפגש הראשון"}</Cta></a>
          <p className="when"><span className="ib">{slot.day} <span className="n">{slot.short}</span>, <span className="n">{slot.start}</span>,</span> <span className="ib">Workies באר שבע</span></p>
        </div></div>
    </section>

    <section className="how s"><div className="w">
      <div><h2>מה Claude יעשה עם החומרים שכבר יש לכם?</h2><p>הקלטה אחת ותמונה אחת הפכו לקרוסלה, לפוסט ולסרטון. בסדנה עושים את זה על העסק שלכם.</p></div>
      <DemoFilm src={MEDIA.film} poster={MEDIA.filmPoster} label="הקלטה ותמונה נכנסות ל-Claude ויוצאים קרוסלה על הסדנה, פוסט וסרטון" />
    </div></section>

    <ClaudeSchedule />

    <section className="cta"><div className="w"><div><h2>{seats.full ? (second ? "שני המועדים מלאים. נרשמים לרשימת ההמתנה" : <>המועד של <span className="n">23.12</span> מלא. אפשר להצטרף לרשימת ההמתנה</>) : second ? <>המועד של <span className="n">23.12</span> מלא. נפתח מועד נוסף: שני <span className="n">28.12</span>, 17:00</> : <>רביעי <span className="n">23.12</span>, 17:00. במימון מלא של Workies, עד 25 משתתפים</>}</h2><Countdown date={slot.date} /></div><a className="btn" href="#register"><Cta seats={seats}>{second ? "שמרו לי מקום ל־28.12" : "שמרו לי מקום למפגש"}</Cta></a></div></section>

    <section className="ex s" id="examples"><div className="w">
      <h2>אותו מפגש, שלושה תוצרים</h2><p className="p">את המפגש הזה אנחנו משווקים באותה דרך שתלמדו בו.</p>
      <div className="g">
        <figure><AutoVideo src={MEDIA.carousel} poster={MEDIA.carouselPoster} label="קרוסלה מונפשת על המפגש" /><figcaption><b>קרוסלה מונפשת</b>שישה שקפים, רעיון אחד בכל שקף</figcaption></figure>
        <figure><AutoVideo src={MEDIA.theme} poster={MEDIA.themePoster} label="תמונת נושא עם נדב בנג'ו" /><figcaption><b>תמונת נושא</b>המרצה, השם והתאריך</figcaption></figure>
        <figure><AutoVideo src={MEDIA.reel} poster={MEDIA.reelPoster} label="רילס על המפגש" controls /><figcaption><b>סרטון לרשתות</b>נערך מקטע בפודקאסט שלנו. אפשר להפעיל קול</figcaption></figure>
      </div>
    </div></section>

    <section className="pre s"><div className="w"><h2>מגיעים עם <span className="c">Claude</span> מותקן</h2><ul>
      {BRING.map(x => <li key={x}><svg viewBox="0 0 26 26" fill="none" stroke="#D97757" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14l6 6L22 7" /></svg>{x}</li>)}
    </ul></div></section>

    <ClaudeSeries slot={slot} />

    <section className="pl s"><div className="w"><h2>נפגשים במתחם Workies</h2><p>דרך אליהו נאוי 24, באר שבע. חניה חינם.</p><div className="g">
      <PageImage editor={editor} slot="place1" fallback={MEDIA.place1} alt="חדר ישיבות ב-Workies" loading="lazy" />
      <PageImage editor={editor} slot="place2" fallback={MEDIA.place2} alt="משרד עם חלון" loading="lazy" />
      <PageImage editor={editor} slot="place3" fallback={MEDIA.place3} alt="משרד עם קיר זכוכית" loading="lazy" />
    </div></div></section>

    <section className="reg s" id="register" ref={register}><div className="w">
      <div><h2>{seats.full ? "נרשמים לרשימת ההמתנה" : second ? "שומרים מקום למועד הנוסף" : "שומרים מקום למפגש הראשון"}</h2>
        <p className="i"><b>{slot.day} <span className="n">{slot.short}.2026</span>, <span className="n">{slot.start}–{slot.end}</span></b><br />Workies, דרך אליהו נאוי 24, באר שבע</p>
        <div className="who"><PageImage editor={editor} slot="speaker" fallback={MEDIA.nadav} alt="נדב בנג'ו" loading="lazy" /><div><b>נדב בנג'ו</b><span>יזם, מנכ״ל Workies, מומחה לפיתוח עסקי משולב&nbsp;AI</span></div></div>
        <p className="i"><b>במימון מלא של Workies.</b> בהרשמה מראש בלבד, עד 25 משתתפים.</p>
        <a className="wa" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M4 20l1.4-4A8.300 8.300 0 1 1 8.500 19z" /><path d="M9 10h6M9 13.500h4" /></svg>שאלה לנדב בוואטסאפ</a>
      </div>
      <div className="box">{second && !seats.full && <p className="nw"><s>רביעי <span className="n">23.12</span></s> מלא. <b>ההרשמה כאן היא למועד הנוסף, שני <span className="n">28.12</span>, 17:00</b></p>}<CampaignValidityGate campaign={CAMPAIGN}><ClaudeMarketingForm seats={seats} /></CampaignValidityGate></div>
    </div></section>

    <footer className="foot"><div className="w"><img src={MEDIA.logo} alt="Workies" /><span className="n">WORK • MEET • GROW</span><span>Claude הוא מוצר של Anthropic. הסדנה עצמאית ואינה מטעמה.</span></div></footer>
    <a className={`btn bar${bar ? " show" : ""}`} href="#register"><Cta seats={seats}>{second ? "שמרו לי מקום ל־28.12" : "שמרו לי מקום ל־23.12"}</Cta></a>
  </div>;
}
