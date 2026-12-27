import { useEffect, useRef } from "react";

// Spoken description of the space, with its text. Stops when the visitor moves to another space.
export default function CatalogNarration({ space, active }) {
  const audio = useRef(null);
  useEffect(() => { if (!active) audio.current?.pause(); }, [active]);
  return <div className="say">
    <h3>תיאור קולי</h3>
    <audio ref={audio} controls preload="none" src={space.narration} aria-label={`תיאור קולי: ${space.name}`} />
    <details><summary>הטקסט המלא</summary><p>{space.script}</p></details>
  </div>;
}
