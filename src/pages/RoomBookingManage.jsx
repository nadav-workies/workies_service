import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { isManagerOrAdmin } from "@/lib/permissions";
import { SECTIONS } from "@/lib/bookingAdmin";
import ManageNav from "@/components/room-booking/manage/ManageNav";
import BookingsBoard from "@/components/room-booking/manage/BookingsBoard";
import ManageLinks from "@/components/room-booking/manage/ManageLinks";
import ManageAccounts from "@/components/room-booking/manage/ManageAccounts";
import ManageSpaces from "@/components/room-booking/manage/ManageSpaces";
import ManageRules from "@/components/room-booking/manage/ManageRules";
import AddonsPanel from "@/components/room-booking/manage/AddonsPanel";
import PackagesPanel from "@/components/room-booking/manage/PackagesPanel";
import CouponsPanel from "@/components/room-booking/manage/CouponsPanel";
import TermsPanel from "@/components/room-booking/manage/TermsPanel";
import SettingsPanel from "@/components/room-booking/manage/SettingsPanel";
import GuestBookingsPanel from "@/components/room-booking/manage/GuestBookingsPanel";

const PANELS = { guests: GuestBookingsPanel, bookings: BookingsBoard, links: ManageLinks, accounts: ManageAccounts, spaces: ManageSpaces, rules: ManageRules, addons: AddonsPanel, packages: PackagesPanel, coupons: CouponsPanel, terms: TermsPanel, settings: SettingsPanel };

export default function RoomBookingManage() {
  const [user, setUser] = useState(undefined);
  const [params, setParams] = useSearchParams();
  useEffect(() => { base44.auth.me().then(setUser); }, []);
  const allowed = !!user && isManagerOrAdmin(user);
  const attention = useQuery({ queryKey: ["room-admin-bookings", "attention"], queryFn: () => base44.entities.SpaceBooking.count({ status: "pending_approval" }), enabled: allowed });
  if (user === undefined) return null;
  if (!allowed) return <Navigate to="/room-booking" replace />;

  const section = SECTIONS.find((s) => s.key === params.get("tab") && !s.to) || SECTIONS[0];
  const Panel = PANELS[section.key];

  return (
    <div className="booking-theme font-body text-foreground space-y-4 lg:space-y-0 lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6" dir="rtl">
      <ManageNav active={section.key} onSelect={(key) => setParams({ tab: key })} attention={attention.data} />
      <div className="min-w-0 space-y-5">
        <header>
          <h1 className="text-2xl md:text-3xl font-bold">{section.title || section.label}</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-3xl">{section.desc}</p>
        </header>
        {Panel && <Panel user={user} />}
      </div>
    </div>
  );
}