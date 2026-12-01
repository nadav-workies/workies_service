import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Wrench, CalendarPlus, LayoutDashboard } from "lucide-react";
import { isManagerOrAdmin } from "@/lib/permissions";
import HomeBookingStats from "@/components/room-booking/HomeBookingStats";

export default function Home() {
  const [user, setUser] = useState(null);
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);
  const isMgr = isManagerOrAdmin(user);
  const location = isMgr
    ? "הקריאה תיפתח בשם Workies — קבלה"
    : user?.default_room_number ? `משרד ${user.default_room_number} יזוהה אוטומטית` : "";

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center text-center gap-6 px-4" dir="rtl">
      <div className="space-y-1">
        <h1 className="text-2xl font-black">שלום{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}</h1>
        <p className="text-muted-foreground text-sm">פתחו קריאה או הזמינו חדר בלחיצה אחת</p>
      </div>
      <div className="flex items-start justify-center gap-6 sm:gap-12">
        <div className="flex flex-col items-center gap-4">
          <Link to="/tickets/new" className="relative group" aria-label="פתיחת קריאה חדשה">
            <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
            <span className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-primary text-primary-foreground shadow-2xl shadow-primary/40 flex items-center justify-center ring-8 ring-primary/15 group-hover:scale-105 group-active:scale-95 transition-transform">
              <Wrench className="w-14 h-14 sm:w-20 sm:h-20" strokeWidth={2.25} />
            </span>
          </Link>
          <div className="space-y-1 max-w-36">
            <p className="text-base sm:text-lg font-bold">פתיחת קריאה מהירה</p>
            {location && <p className="text-xs text-primary font-medium">{location}</p>}
          </div>
        </div>
        <div className="flex flex-col items-center gap-4">
          <Link to="/room-booking" className="relative group" aria-label="הזמנת חדר ביומן">
            <span className="absolute inset-0 rounded-full bg-blue-600/30 animate-ping" />
            <span className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-blue-600 text-white shadow-2xl shadow-blue-600/40 flex items-center justify-center ring-8 ring-blue-600/15 group-hover:scale-105 group-active:scale-95 transition-transform">
              <CalendarPlus className="w-14 h-14 sm:w-20 sm:h-20" strokeWidth={2.25} />
            </span>
          </Link>
          <div className="space-y-1 max-w-36">
            <p className="text-base sm:text-lg font-bold">הזמנת חדר ביומן</p>
            <p className="text-xs text-blue-600 font-medium">יומן יומי ושבועי, בלי להזדהות שוב</p>
          </div>
        </div>
      </div>
      <HomeBookingStats />
      {isMgr && (
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground underline">
          <LayoutDashboard className="w-4 h-4" />לדשבורד התפעול
        </Link>
      )}
    </div>
  );
}