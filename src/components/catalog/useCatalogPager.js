import { useCallback, useEffect, useRef, useState } from "react";

// Sideways pager over native scrolling: tracks the visible page and keeps the address (#room-70) in step, so every space has its own link.
export default function useCatalogPager(ids) {
  const track = useRef(null);
  const [current, setCurrent] = useState(() => Math.max(0, ids.indexOf(window.location.hash.slice(1))));
  const page = useRef(current);

  const go = useCallback((i, behavior) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = track.current?.children[Math.max(0, Math.min(ids.length - 1, i))];
    el?.scrollIntoView({ behavior: behavior || (calm ? "auto" : "smooth"), inline: "start", block: "nearest" });
  }, [ids]);

  useEffect(() => {
    go(page.current, "auto");
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = [...track.current.children].indexOf(e.target);
      if (i === page.current) return;
      page.current = i;
      setCurrent(i);
      window.history.replaceState(window.history.state, "", i ? `#${ids[i]}` : window.location.pathname + window.location.search);
    }), { root: track.current, threshold: 0.6 });
    [...track.current.children].forEach((el) => io.observe(el));

    const onKey = (e) => {
      if (/VIDEO|AUDIO|INPUT/.test(e.target.tagName)) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); go(page.current + 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(page.current - 1); }
    };
    const onHash = () => { const i = ids.indexOf(window.location.hash.slice(1)); if (i >= 0) go(i, "auto"); };
    let timer;
    const onResize = () => { clearTimeout(timer); const keep = page.current; timer = setTimeout(() => go(keep, "auto"), 120); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("resize", onResize);
    return () => { io.disconnect(); clearTimeout(timer); window.removeEventListener("keydown", onKey); window.removeEventListener("hashchange", onHash); window.removeEventListener("resize", onResize); };
  }, [go, ids]);

  return { track, current, go };
}
