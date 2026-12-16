import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { creditsLabel } from "@/lib/roomBooking";
import RoomGallery from "@/components/room-booking/RoomGallery";

export default function RoomPreviewDialog({ space, onClose, onWeek }) {
  const price = space.credits_eligible
    ? `${creditsLabel(space.credit_rate)} ${space.booking_unit === "day" ? "ליום" : "לשעה"}`
    : space.price ? `₪${space.price} ${space.booking_unit === "day" ? "ליום" : "לשעה"} + מע״מ` : "";

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-xl max-h-[92dvh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>{space.name}</DialogTitle>
          <DialogDescription>{[space.capacity && `עד ${space.capacity} משתתפים`, price].filter(Boolean).join(" · ")}</DialogDescription>
        </DialogHeader>
        <RoomGallery space={space} />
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