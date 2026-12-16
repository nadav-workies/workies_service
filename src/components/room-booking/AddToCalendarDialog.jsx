import { CalendarCheck, CalendarPlus, Download, Mail } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { longDayLabel, timeRange } from "@/lib/roomBooking";
import { googleUrl, outlookUrl, downloadIcs } from "@/lib/calendarLinks";

// Shown right after a booking is confirmed: the email with the invite is on its way, and the customer picks a calendar.
export default function AddToCalendarDialog({ booking: b, onClose }) {
  const link = "h-12 w-full justify-start gap-3 text-base";
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-md" dir="rtl">
        <DialogHeader className="items-center text-center">
          <span className="mb-1 grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-700 animate-in zoom-in duration-300"><CalendarCheck className="h-7 w-7" /></span>
          <DialogTitle>ההזמנה אושרה</DialogTitle>
          <DialogDescription>{b.space_name} · {longDayLabel(b.date)} · {timeRange(b.start, b.end)}</DialogDescription>
        </DialogHeader>
        <p className="flex items-start gap-2 rounded-xl bg-accent p-3 text-sm">
          <Mail className="mt-0.5 h-4 w-4 shrink-0" />
          שלחנו לך מייל אישור עם זימון ליומן. אפשר גם להוסיף עכשיו ליומן שבחרת:
        </p>
        <div className="space-y-2">
          <Button asChild variant="outline" className={link}>
            <a href={googleUrl(b)} target="_blank" rel="noopener noreferrer"><CalendarPlus />Google Calendar</a>
          </Button>
          <Button asChild variant="outline" className={link}>
            <a href={outlookUrl(b)} target="_blank" rel="noopener noreferrer"><CalendarPlus />Outlook</a>
          </Button>
          <Button variant="outline" className={link} onClick={() => downloadIcs(b)}>
            <Download />Apple או יומן אחר (קובץ זימון)
          </Button>
        </div>
        <Button className="h-11" onClick={onClose}>סיום</Button>
      </DialogContent>
    </Dialog>
  );
}