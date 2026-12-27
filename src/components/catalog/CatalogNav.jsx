import { useEffect, useRef } from "react";
import { SPACES } from "@/lib/spacesCatalog";
import { EV_IMAGES } from "@/lib/eventorContent";

const LABELS = ["כל החללים", ...SPACES.map((s) => s.name.replace("חדר ישיבות", "חדר"))];

export default function CatalogNav({ current, go }) {
  const nav = useRef(null);
  useEffect(() => {
    const n = nav.current, a = n.children[current].getBoundingClientRect(), c = n.getBoundingClientRect();
    n.scrollBy({ left: a.left + a.width / 2 - c.left - c.width / 2, behavior: "smooth" });
  }, [current]);
  return <header>
    <img src={EV_IMAGES.logo} alt="Workies" />
    <nav ref={nav} aria-label="החללים בקטלוג">
      {LABELS.map((t, i) => <button key={t} type="button" aria-current={i === current} onClick={() => go(i)}>{t}</button>)}
    </nav>
  </header>;
}
