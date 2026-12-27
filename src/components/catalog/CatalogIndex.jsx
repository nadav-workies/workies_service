import { useState } from "react";
import { SPACES, imageUrl } from "@/lib/spacesCatalog";

const SIZES = [5, 8, 12, 20, 40, 80];
const FACTS = [["חניה", "חינם, צמודה למתחם"], ["נגישות", "המתחם נגיש"], ["קפה", "פינת קפה, תה ומים"], ["כתובת", "דרך אליהו נאוי 24, באר שבע, מול ביג"]];

// First page of the catalog: all spaces, with a filter by number of participants.
export default function CatalogIndex({ onOpen }) {
  const [size, setSize] = useState(0);
  return <>
    <div className="hero"><img src={imageUrl(SPACES[0].photos[0])} alt="" /><div className="in">
      <span className="tag">איוונטור, כיתות וחדרי ישיבות · באר שבע</span>
      <h1>קטלוג <em>החללים</em> של וורקיז</h1>
      <p>תשעה חללים במתחם אחד בבאר שבע, מחדר לשיחה של כמה אנשים ועד אולם ל־80 משתתפים. בכל עמוד יש סרטון, תמונות ומפרט, כדי שתוכלו להשוות ולבחור.</p>
      <div className="ask"><b>כמה משתתפים?</b>
        {SIZES.map((n) => <button key={n} type="button" aria-pressed={size === n} onClick={() => setSize(size === n ? 0 : n)}>{n}</button>)}
      </div>
    </div></div>
    <div className="in">
      <div className="grid">
        {SPACES.map((s, i) => <button key={s.id} type="button" className={`card${s.capacity < size ? " off" : ""}`} onClick={() => onOpen(i + 1)}>
          <img src={imageUrl(s.photos[0])} alt="" loading="lazy" />
          <span className="t"><strong>{s.name}</strong><span className="c">עד {s.capacity}</span></span><small>{s.subtitle}</small>
        </button>)}
      </div>
      <div className="all">{FACTS.map(([k, v]) => <div key={k}><b>{k}</b><span>{v}</span></div>)}</div>
    </div>
  </>;
}
