import { useEffect, useRef, useState } from "react";

const calmNow = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches;

// Muted looping video that plays only while it is on screen.
export function AutoVideo({ src, poster, label, controls = false }) {
  const ref = useRef(null);
  const [calm] = useState(calmNow);
  useEffect(() => {
    const v = ref.current;
    v.muted = true;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !calm) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.3 });
    io.observe(v);
    return () => io.disconnect();
  }, [calm]);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" controls={controls || calm} aria-label={label} />;
}

// The demo film, with its own play / pause button.
export function DemoFilm({ src, poster, label }) {
  const ref = useRef(null);
  const stopped = useRef(false);
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    const v = ref.current;
    v.muted = true;
    stopped.current = calmNow();
    const play = () => { if (!stopped.current) v.play().catch(() => {}); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); else v.pause(); });
    io.observe(v);
    // Some phones refuse autoplay until the first touch.
    const kick = () => { if (v.paused && v.getBoundingClientRect().bottom > 0) play(); };
    window.addEventListener("touchend", kick, { passive: true, once: true });
    return () => { io.disconnect(); window.removeEventListener("touchend", kick); };
  }, []);
  function toggle() {
    const v = ref.current;
    stopped.current = !v.paused;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  }
  return <div className="film">
    <video ref={ref} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} onClick={toggle} />
    <button type="button" className="pz" onClick={toggle} aria-label={paused ? "הפעלת הסרטון" : "עצירת הסרטון"}>{paused ? "▶" : "❚❚"}</button>
  </div>;
}

// Plain image on the live page; in edit mode (?edit=1) an admin clicks it to replace it.
export function PageImage({ editor, slot, fallback, mobile, alt, className = "", ...rest }) {
  const input = useRef(null);
  const [error, setError] = useState("");
  const custom = editor.images[slot];
  const img = <img src={custom || fallback} alt={alt} title={editor.canEdit ? error || "לחיצה להחלפת התמונה" : undefined} {...rest}
    className={`${className}${editor.canEdit ? " scene-edit" : ""}`} onClick={editor.canEdit ? () => input.current.click() : undefined} />;
  const shown = mobile && !custom ? <picture><source media="(max-width:800px)" srcSet={mobile} />{img}</picture> : img;
  if (!editor.canEdit) return shown;
  return <>{shown}<input ref={input} type="file" accept="image/*" hidden onChange={async e => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try { await editor.upload(slot, file); } catch { setError("ההעלאה נכשלה"); }
  }} /></>;
}
