import { useState } from "react";
import { ChevronRight, ChevronLeft, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { creditsLabel } from "@/lib/roomBooking";

export default function RoomPreviewDialog({ space, onClose, onWeek }) {
  const [i, setI] = useState(0);
  const imgs = space.images;
  const price = space.credits_eligible
    ? `${creditsLabel(space.credit_rate)} ${space.booking_unit === "day" ? "ליום" : "לשעה"}`
    : space.price ? `₪${space.price} ${space.booking_unit === "day" ? "ליום" : "לשעה"} + מע״מ` : "";
  const go = (d) => setI((i + d + imgs.length) % imgs.length);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-xl max-h-[92dvh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>{space.name}</DialogTitle>
          <DialogDescription>{[space.capacity && `עד ${space.capacity} משתתפים`, price].filter(Boolean).join(" · ")}</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-video rounded-xl overflow-hidden bg-muted">
          {imgs.length ? <img src={imgs[i]} alt={`${space.name}, תמונה ${i + 1}`} className="w-full h-full object-cover" /> : (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">עוד אין תמונות לחדר הזה</p>
          )}
          {imgs.length > 1 && (
            <>
              <Button variant="secondary" size="icon" className="absolute top-1/2 -translate-y-1/2 right-2 h-11 w-11" onClick={() => go(-1)} aria-label="התמונה הקודמת"><ChevronRight /></Button>
              <Button variant="secondary" size="icon" className="absolute top-1/2 -translate-y-1/2 left-2 h-11 w-11" onClick={() => go(1)} aria-label="התמונה הבאה"><ChevronLeft /></Button>
              <span className="absolute bottom-2 left-2 rounded-md bg-secondary text-secondary-foreground text-xs px-2 py-0.5">{i + 1} מתוך {imgs.length}</span>
            </>
          )}
        </div>
        {space.description && <p className="text-sm">{space.description}</p>}
        {!!space.amenities.length && (
          <div>
            <p className="text-sm font-semibold mb-1.5">מה כלול</p>
            <ul className="grid grid-cols-2 gap-1.5 text-sm">
              {space.amenities.map((a) => <li key={a} className="flex items-center gap-1.5"><Check className="w-4 h-4 shrink-0" />{a}</li>)}
            </ul>
          </div>
        )}
        <Button className="h-11" onClick={() => onWeek(space)}>לזמינות השבועית של החדר</Button>
      </DialogContent>
    </Dialog>
  );
}