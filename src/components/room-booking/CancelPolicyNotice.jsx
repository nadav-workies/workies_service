import { AlertTriangle } from "lucide-react";
import { cutoffLabel } from "@/lib/roomBooking";

// Shown before confirming: until when the booking can be changed, or a clear warning when it already can't.
export default function CancelPolicyNotice({ deadline, rules }) {
  if (deadline.passed) {
    return (
      <div className="flex gap-2 rounded-xl border-2 border-destructive bg-destructive/10 p-3 text-sm text-destructive" role="alert">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <p className="font-semibold">
          ההזמנה מתחילה בעוד פחות מ-{cutoffLabel(rules)}. אחרי האישור לא יהיה אפשר לבטל או לשנות אותה, והקרדיטים לא יוחזרו.
        </p>
      </div>
    );
  }
  return <p className="text-sm text-muted-foreground">אפשר לשנות או לבטל עד {deadline.label}. אחרי המועד הזה הקרדיטים לא חוזרים.</p>;
}