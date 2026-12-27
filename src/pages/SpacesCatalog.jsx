import { useEffect } from "react";
import "@/components/catalog/SpacesCatalog.css";
import { SPACES } from "@/lib/spacesCatalog";
import { catalogHeadTags } from "@/lib/catalogSeo";
import useCatalogPager from "@/components/catalog/useCatalogPager";
import CatalogNav from "@/components/catalog/CatalogNav";
import CatalogIndex from "@/components/catalog/CatalogIndex";
import CatalogRoom from "@/components/catalog/CatalogRoom";

const IDS = ["all", ...SPACES.map((s) => s.id)];

// Public catalog of meeting rooms, classrooms and Eventor. Staff share it from /spaces-catalog.
export default function SpacesCatalog() {
  const { track, current, go } = useCatalogPager(IDS);
  useEffect(() => catalogHeadTags(), []);
  const last = SPACES.length;
  return <div dir="rtl" lang="he" className="sc">
    <CatalogNav current={current} go={go} />
    <main ref={track} className="sc-track" tabIndex={-1}>
      <section className="pg sc-index" aria-label="כל החללים"><CatalogIndex onOpen={go} /></section>
      {SPACES.map((s, i) => <section key={s.id} className="pg rm" aria-label={s.name}><CatalogRoom space={s} active={current === i + 1} /></section>)}
    </main>
    <footer>
      <button type="button" disabled={!current} onClick={() => go(current - 1)}>{current > 1 ? SPACES[current - 2].name : "כל החללים"}</button>
      <span aria-live="polite">{current ? `${current} מתוך ${last}` : "כל החללים"}</span>
      <button type="button" disabled={current === last} onClick={() => go(current + 1)}>{current < last ? SPACES[current].name : "סוף הקטלוג"}</button>
    </footer>
  </div>;
}
