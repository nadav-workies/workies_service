import { useState } from "react";
import { ChevronRight, ChevronLeft, ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

// Photo gallery of one room: a large photo with arrows and a row of thumbnails underneath.
export default function RoomGallery({ space, className }) {
  const [i, setI] = useState(0);
  const imgs = space.images || [];
  const go = (d) => setI((i + d + imgs.length) % imgs.length);

  if (!imgs.length) return (
    <div className={cn("flex aspect-[16/9] flex-col items-center justify-center gap-2 rounded-xl bg-muted text-sm text-muted-foreground", className)}>
      <ImageOff className="h-6 w-6" />עוד אין תמונות לחדר הזה
    </div>
  );

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-muted">
        <img key={imgs[i]} src={imgs[i]} alt={`${space.name}, תמונה ${i + 1}`} className="h-full w-full object-cover animate-in fade-in duration-300" />
        {imgs.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="התמונה הקודמת" className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-foreground shadow transition hover:bg-card"><ChevronRight className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="התמונה הבאה" className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-foreground shadow transition hover:bg-card"><ChevronLeft className="h-5 w-5" /></button>
            <span className="absolute bottom-2 left-2 rounded-full bg-secondary/90 px-2.5 py-0.5 text-xs text-secondary-foreground tabular-nums">{i + 1}/{imgs.length}</span>
          </>
        )}
      </div>
      {imgs.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {imgs.map((src, n) => (
            <button key={src} type="button" onClick={() => setI(n)} aria-label={`תמונה ${n + 1}`}
              className={cn("h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition", n === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}>
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}