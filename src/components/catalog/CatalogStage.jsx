import { useEffect, useRef, useState } from "react";
import { imageUrl, videoUrl } from "@/lib/spacesCatalog";

// Video first, photos next to it. The video loads and plays only while its page is on screen.
export default function CatalogStage({ space, active }) {
  const [photo, setPhoto] = useState("");
  const [loaded, setLoaded] = useState(false);
  const video = useRef(null);
  const poster = imageUrl(space.photos[0]);

  useEffect(() => { if (active) setLoaded(true); }, [active]);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (!active) { v.pause(); return; }
    // Browsers may refuse autoplay; the player's own controls stay available.
    if (loaded && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
  }, [active, loaded, photo]);

  return <div>
    <div className="stage">
      {photo ? <img src={imageUrl(photo)} alt={space.name} />
        : <video ref={video} muted loop playsInline controls preload="none" poster={poster} src={loaded ? videoUrl(space.video) : undefined} aria-label={`סרטון: ${space.name}`} />}
    </div>
    <div className="th">
      <button type="button" aria-pressed={!photo} aria-label="סרטון" onClick={() => setPhoto("")}><img src={poster} alt="" loading="lazy" /><i>סרטון</i></button>
      {space.photos.map((p, i) => <button key={p} type="button" aria-pressed={photo === p} aria-label={`תמונה ${i + 1}`} onClick={() => setPhoto(p)}><img src={imageUrl(p)} alt="" loading="lazy" /></button>)}
    </div>
  </div>;
}
