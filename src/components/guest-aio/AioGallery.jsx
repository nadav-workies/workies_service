import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const arrow = "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow hover:bg-card";

// The space's pictures. With no pictures: a plain coloured square with the space's name.
export default function AioGallery({ images = [], name }) {
  const [index, setIndex] = useState(0);
  if (!images.length) {
    return <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-secondary p-6 text-center text-2xl font-bold text-secondary-foreground sm:aspect-[16/10]">{name}</div>;
  }
  const go = (d) => setIndex((index + d + images.length) % images.length);
  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-2xl bg-muted">
        <img src={images[index]} alt={`${name}, תמונה ${index + 1}`} className="aspect-[16/10] w-full object-cover" />
        {images.length > 1 && (
          <>
            <button type="button" aria-label="התמונה הקודמת" onClick={() => go(-1)} className={cn(arrow, "right-3")}><ChevronRight className="h-5 w-5" /></button>
            <button type="button" aria-label="התמונה הבאה" onClick={() => go(1)} className={cn(arrow, "left-3")}><ChevronLeft className="h-5 w-5" /></button>
            <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{index + 1} מתוך {images.length}</span>
          </>
        )}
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