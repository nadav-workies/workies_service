import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { isManagerOrAdmin } from "@/lib/permissions";
import { SECTIONS } from "@/lib/bookingAdmin";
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

// The section menu lives in the main sidebar, under "הזמנת חדרים".
export default function RoomBookingManage() {
  const [user, setUser] = useState(undefined);
  const [params] = useSearchParams();
  useEffect(() => { base44.auth.me().then(setUser); }, []);
  if (user === undefined) return null;
  if (!isManagerOrAdmin(user)) return <Navigate to="/room-booking" replace />;

  const section = SECTIONS.find((s) => s.key === params.get("tab") && !s.to) || SECTIONS[0];
  const Panel = PANELS[section.key];

  return (
    <div className="space-y-5" dir="rtl">
      <header>
        <p className="text-xs text-muted-foreground">הזמנת חדרים · ניהול</p>
        <h1 className="text-2xl font-bold mt-0.5">{section.title || section.label}</h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-3xl">{section.desc}</p>
      </header>
      {Panel && <Panel user={user} />}
    </div>
  );
}