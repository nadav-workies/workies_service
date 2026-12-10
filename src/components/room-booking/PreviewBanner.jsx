import { Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setViewAs } from "@/lib/viewAs";

export default function PreviewBanner({ name }) {
  return (
    <div className="sticky top-0 z-30 flex items-center gap-3 bg-blue-600 text-white px-4 py-2.5" role="status" dir="rtl">
      <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0 text-sm">
        <p className="font-semibold truncate">צפייה כמשתמש: {name}</p>
        <p className="text-white/85 text-xs">כך הלקוח רואה את המערכת, כולל התפריט. מצב צפייה בלבד: אי אפשר להזמין, לבטל, לשנות או לנצל קרדיטים בשם הלקוח.</p>
      </div>
      <Button size="sm" variant="secondary" className="h-9 shrink-0 bg-white text-blue-700 hover:bg-white/90" onClick={() => setViewAs(null)}>
        <X className="w-4 h-4" />יציאה
      </Button>
    </div>
  );
}