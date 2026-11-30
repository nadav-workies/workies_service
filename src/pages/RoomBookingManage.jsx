import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { isManagerOrAdmin } from "@/lib/permissions";
import ManageBookings from "@/components/room-booking/manage/ManageBookings";
import ManageLinks from "@/components/room-booking/manage/ManageLinks";
import ManageAccounts from "@/components/room-booking/manage/ManageAccounts";
import ManageSpaces from "@/components/room-booking/manage/ManageSpaces";
import ManageRules from "@/components/room-booking/manage/ManageRules";

const TABS = [["bookings", "הזמנות"], ["links", "משתמשים ושיוך"], ["accounts", "לקוחות וקרדיטים"], ["spaces", "חללים"], ["rules", "כללי הזמנה"]];

export default function RoomBookingManage() {
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState("bookings");
  useEffect(() => { base44.auth.me().then(setUser); }, []);
  if (user === undefined) return null;
  if (!isManagerOrAdmin(user)) return <Navigate to="/room-booking" replace />;

  return (
    <div className="booking-theme font-body text-foreground space-y-5" dir="rtl">
      <div>
        <Link to="/room-booking" className="inline-flex items-center gap-1 text-sm text-muted-foreground underline min-h-11"><ChevronRight className="w-4 h-4" />חזרה ליומן החדרים</Link>
        <h1 className="text-2xl md:text-3xl font-bold">ניהול הזמנות חללים</h1>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={cn("h-11 px-5 rounded-full border text-sm font-medium whitespace-nowrap", tab === key ? "bg-foreground text-background border-foreground" : "bg-card border-input text-muted-foreground")}>
            {label}
          </button>
        ))}
      </div>
      {tab === "bookings" && <ManageBookings />}
      {tab === "links" && <ManageLinks user={user} />}
      {tab === "accounts" && <ManageAccounts />}
      {tab === "spaces" && <ManageSpaces />}
      {tab === "rules" && <ManageRules />}
    </div>
  );
}