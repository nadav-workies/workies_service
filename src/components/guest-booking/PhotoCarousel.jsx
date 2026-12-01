import { useState } from "react";
import { ImageIcon } from "lucide-react";

// Swipeable photos, full width on phones.
export default function PhotoCarousel({ images, name }) {
  const [index, setIndex] = useState(0);
  if (!images.length) {
    return <div className="-mx-5 flex aspect-[16/10] items-center justify-center bg-muted text-muted-foreground sm:mx-0 sm:rounded-2xl"><ImageIcon className="h-10 w-10" /></div>;
  }
  return (
    <div className="relative -mx-5 sm:mx-0">
      <div
        onScroll={(e) => setIndex(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] sm:rounded-2xl"
      >
        {images.map((src, i) => (
          <img key={src + i} src={src} alt={`${name}, תמונה ${i + 1}`} loading={i ? "lazy" : "eager"} className="aspect-[16/10] w-full shrink-0 snap-center object-cover lg:aspect-[21/9]" />
        ))}
      </div>
      {images.length > 1 && <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{index + 1}/{images.length}</span>}
    </div>
  );
}