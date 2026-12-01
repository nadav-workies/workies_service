import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Main photo with arrows, a counter and thumbnails. Swipe on phones.
export default function PhotoCarousel({ images, name, className }) {
  const [index, setIndex] = useState(0);
  const touch = useRef(null);
  if (!images.length) {
    return <div className={cn("flex aspect-[16/10] items-center justify-center rounded-2xl bg-muted text-muted-foreground", className)}><ImageIcon className="h-10 w-10" /></div>;
  }
  const go = (d) => setIndex((index + d + images.length) % images.length);
  const arrow = "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow hover:bg-card";
  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative overflow-hidden rounded-2xl bg-muted"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx > 0 ? 1 : -1); }}>
        <img src={images[index]} alt={`${name}, תמונה ${index + 1}`} className="aspect-[16/10] w-full object-cover" />
        {images.length > 1 && (
          <>
            <button type="button" aria-label="התמונה הקודמת" onClick={() => go(-1)} className={cn(arrow, "right-3")}><ChevronRight className="h-5 w-5" /></button>
            <button type="button" aria-label="התמונה הבאה" onClick={() => go(1)} className={cn(arrow, "left-3")}><ChevronLeft className="h-5 w-5" /></button>
          </>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{index + 1} מתוך {images.length}</span>
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {images.map((src, i) => (
            <button key={src + i} type="button" onClick={() => setIndex(i)} aria-label={`תמונה ${i + 1}`} aria-current={i === index}
              className={cn("h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition", i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}>
              <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}