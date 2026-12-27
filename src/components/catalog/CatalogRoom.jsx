import { CATALOG_PHONE, CATALOG_WHATSAPP } from "@/lib/spacesCatalog";
import seatingPlan from "@/lib/seatingPlan";
import CatalogStage from "./CatalogStage";
import CatalogNarration from "./CatalogNarration";

export default function CatalogRoom({ space, active }) {
  return <div className="in">
    <CatalogStage space={space} active={active} />
    <div className="ex">
      <h3>סידור הישיבה</h3>
      <div className="lay">
        {space.layouts.map(([kind, label]) => <figure key={kind}><div dangerouslySetInnerHTML={{ __html: seatingPlan(kind) }} />{label}</figure>)}
      </div>
      {space.narration && <CatalogNarration space={space} active={active} />}
    </div>
    <div className="inf">
      <div className="head"><div><h2>{space.name}</h2><p>{space.subtitle}</p></div><div className="cap"><span>עד</span><b>{space.capacity}</b><span>משתתפים</span></div></div>
      <p className="lead">{space.lead}</p>
      <h3>מפרט</h3>
      <dl className="sp">
        {space.spec.map(([k, lines]) => <div key={k}><dt>{k}</dt><dd>{lines.map((t) => <span key={t} style={{ display: "block" }}>{t}</span>)}</dd></div>)}
      </dl>
      <div className="go"><a className="b" href={CATALOG_WHATSAPP} target="_blank" rel="noopener noreferrer">בדיקת זמינות בוואטסאפ</a>
        <span>או בטלפון <a href={`tel:${CATALOG_PHONE.replace("-", "")}`} dir="ltr" className="tel">{CATALOG_PHONE}</a></span></div>
    </div>
  </div>;
}
