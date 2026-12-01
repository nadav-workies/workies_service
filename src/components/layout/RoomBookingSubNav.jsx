import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { SECTIONS } from "@/lib/bookingAdmin";

// Managers only: the booking back office as a submenu of "הזמנת חדרים" in the main sidebar.
export default function RoomBookingSubNav({ onNavigate }) {
  const location = useLocation();
  const onManage = location.pathname.startsWith("/room-booking/manage");
  const tab = new URLSearchParams(location.search).get("tab") || SECTIONS[0].key;
  const attention = useQuery({
    queryKey: ["room-admin-bookings", "attention"],
    queryFn: () => base44.entities.SpaceBooking.count({ status: "pending_approval" }),
  });
  const items = SECTIONS.map((s) => ({
    key: s.key, label: s.label, to: s.to || `/room-booking/manage?tab=${s.key}`,
    active: s.to ? location.pathname === s.to : onManage && tab === s.key,
  }));
  return (
    <div className="mr-5 border-r border-sidebar-border pr-2 py-1 space-y-0.5">
      {items.map((s) => (
        <Link
          key={s.key}
          to={s.to}
          onClick={onNavigate}
          className={cn(
            "flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors",
            s.active ? "bg-sidebar-accent text-primary font-semibold" : "text-sidebar-foreground/60 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          )}>
          <span className="truncate">{s.label}</span>
          {s.key === "bookings" && attention.data > 0 && <span className="text-[10px] rounded-full bg-primary text-primary-foreground px-1.5 py-0.5">{attention.data}</span>}
        </Link>
      ))}
    </div>
  );
}