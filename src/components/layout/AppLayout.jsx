import { Outlet, Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { LayoutDashboard, Ticket, AlertTriangle, Plus, Settings, Users, LogOut, Menu, X, Bell, MapPin, Star, Archive, Sparkles, Shield, GraduationCap, Megaphone, Wrench, Gift, Mail, ChevronUp, ChevronDown, ArrowUpDown, RotateCcw, UtensilsCrossed, CalendarDays, BookOpen, Images } from "lucide-react";
import { CATALOG_URL } from "@/lib/spacesCatalog";
import useNavOrder from "@/components/layout/useNavOrder";
import RoomBookingSubNav from "@/components/layout/RoomBookingSubNav";
import NavItem from "@/components/layout/NavItem";
import NavEditList from "@/components/layout/NavEditList";
import GoogleReviewLink from "@/components/layout/GoogleReviewLink";
import ViewAsPicker from "@/components/room-booking/ViewAsPicker";
import PreviewBanner from "@/components/room-booking/PreviewBanner";
import { useViewAs } from "@/lib/viewAs";
import { logoutCustomer } from "@/lib/customerSession";
import useBrandTheme from "@/lib/useBrandTheme";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isAdmin, isManagerOrAdmin, canManageLeads, canManagePermissions, canManageCustomers, canManageMaintenancePlan } from "@/lib/permissions";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const viewAs = useViewAs();
  useBrandTheme();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const adminRole = isAdmin(user);
  const mgrOrAdmin = isManagerOrAdmin(user);

  const navItems = [
  { label: "פתיחת קריאה מהירה", path: "/", icon: Plus },
  { label: "דשבורד", path: "/dashboard", icon: LayoutDashboard },
  { label: "כל הקריאות", path: "/tickets", icon: Ticket, managerOnly: true },
  { label: "הזמנת חדרים", path: "/room-booking", icon: CalendarDays },
  { label: "קטלוג חללים", path: "/spaces-catalog", icon: Images, copyUrl: CATALOG_URL, leadsAccess: true },
  { label: "מדריך למשתמש", path: "/guide", icon: BookOpen },
  { label: "חבר מביא חבר", path: "/friend-referral", icon: Gift },
  { label: "עמודי נחיתה", path: "/landing-pages", icon: Megaphone, leadsAccess: true },
  { label: "דיוור", path: "/mailing", icon: Mail, leadsAccess: true },
  { label: "הזמנות הסעדה", path: "/catering", icon: UtensilsCrossed, leadsAccess: true },

  { label: "מפת שירות", path: "/service-map", icon: MapPin, managerOnly: true },
  { label: "חורגות SLA", path: "/sla-report", icon: AlertTriangle, managerOnly: true },
  { label: "סקרי שירות", path: "/survey-responses", icon: Star, managerOnly: true },
  { label: "בקרת ניקיון", path: "/cleaning-report", icon: Sparkles, managerOnly: true },
  { label: "הגדרות SLA", path: "/sla-settings", icon: Settings, adminOnly: true },
  { label: "הודעות", path: "/messages", icon: Bell, managerOnly: true },
  { label: "ניהול לקוחות", path: "/users", icon: Users, managerOnly: true },
  { label: "קהילה ותוכן", path: "/community-content", icon: Megaphone, managerOnly: true },
  { label: "תוכנית תחזוקה", path: "/maintenance-plan", icon: Wrench, maintenanceAccess: true },
  { label: "קליטת עובד", path: "/onboarding", icon: GraduationCap, managerOnly: true },
  { label: "ניהול הרשאות", path: "/permissions", icon: Shield, adminOnly: true },
  { label: "איפוס נתוני ניסיון", path: "/reset-test-data", icon: Archive, adminOnly: true }].
  filter((item) => {
    if (item.adminOnly && !adminRole) return false;
    if (item.managerOnly && !mgrOrAdmin) return false;
    if (item.maintenanceAccess && !canManageMaintenancePlan(user)) return false;
    if (item.leadsAccess && !canManageLeads(user)) return false;
    return true;
  });

  const { sorted, reorder, reset } = useNavOrder(user, navItems);
  const [editing, setEditing] = useState(false);

  // Occasional customers have their own area: only their room bookings, not the building's screens.
  if (user?.account_type === "guest") return <Navigate to="/my-bookings" replace />;

  const handleLogout = () => (user?.device ? logoutCustomer() : base44.auth.logout("/login?staff=1"));
  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="min-h-screen bg-background flex" dir="rtl">
      {/* Mobile overlay */}
      {mobileOpen &&
      <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={closeMobile} />
      }

      {/* Sidebar */}
      <aside className={cn(
        "fixed top-0 right-0 h-full w-60 bg-sidebar text-sidebar-foreground z-50 flex flex-col transition-transform duration-300",
        mobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
      )}>
        {/* Logo */}
        <div className="flex items-center justify-between h-14 px-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <img src="https://base44.app/api/apps/6a1d5a36316988d9f113f88e/files/mp/public/6a1d5a36316988d9f113f88e/e07d42dc38391f279dff45ae14adef04_logo.png" alt="Workies Service" className="w-9 h-9 rounded-lg object-cover shrink-0" />
            <div>
              <p className="font-bold text-sm leading-tight">Workies שירות ותמיכה</p>
              <p className="text-[10px] text-sidebar-foreground/50">קריאות שירות</p>
            </div>
          </div>
          <button onClick={closeMobile} className="lg:hidden p-1 rounded hover:bg-sidebar-accent">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New ticket CTA */}
        <div className="p-3 grid grid-cols-2 gap-2">
          <Button
            onClick={() => {navigate("/tickets/new");closeMobile();}}
            className="w-full gap-1.5 text-sm px-2">
            <Plus className="w-4 h-4" />
            קריאה חדשה
          </Button>
          <Button
            onClick={() => {navigate("/room-booking", { state: { book: Date.now() } });closeMobile();}}
            className="w-full gap-1.5 text-sm px-2 bg-blue-600 text-white hover:bg-blue-700">
            <Plus className="w-4 h-4" />
            הזמנת חדר
          </Button>
        </div>

        {/* Nav */}
        <div className="flex items-center justify-between px-4 pb-1 text-[11px] text-sidebar-foreground/50">
          <span>{editing ? "סידור התפריט" : "תפריט"}</span>
          <div className="flex items-center gap-1">
            {editing && <button onClick={reset} title="סדר ברירת מחדל" className="p-1 rounded hover:bg-sidebar-accent"><RotateCcw className="w-3.5 h-3.5" /></button>}
            {!user?.device && <button onClick={() => setEditing(!editing)} title="סידור התפריט" className={cn("flex items-center gap-1 px-1.5 py-1 rounded hover:bg-sidebar-accent", editing && "text-primary")}>
              <ArrowUpDown className="w-3.5 h-3.5" />{editing ? "סיום" : "סידור"}
            </button>}
          </div>
        </div>
        <nav className="flex-1 px-2 space-y-0.5 overflow-y-auto">
          {editing ? <NavEditList items={sorted} onReorder={reorder} /> : sorted.map((item) => {
            const active = item.path === "/" ? location.pathname === "/" : location.pathname.startsWith(item.path);
            const hasSub = item.path === "/room-booking" && mgrOrAdmin;
            return (
              <NavItem
                key={item.path}
                item={item}
                active={active}
                onNavigate={closeMobile}
                sub={hasSub ? <RoomBookingSubNav onNavigate={closeMobile} /> : null}
                defaultOpen={location.pathname.startsWith("/room-booking/manage")} />);
          })}
        </nav>
        <GoogleReviewLink />

        {/* User */}
        {user &&
        <div className="p-3 border-t border-sidebar-border space-y-2">
            {mgrOrAdmin && <ViewAsPicker className="h-9 text-xs bg-sidebar-accent border-sidebar-border text-sidebar-foreground" />}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-xs font-bold shrink-0">
                {user.full_name?.[0] || "U"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">{user.full_name}</p>
                <p className="text-[10px] text-sidebar-foreground/50 truncate">{user.device ? [user.company, user.office && `משרד ${user.office}`].filter(Boolean).join(" · ") : user.role}</p>
              </div>
              <button onClick={handleLogout} aria-label="יציאה" title="יציאה" className="p-1.5 rounded hover:bg-sidebar-accent">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        }
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:mr-60 min-w-0 overflow-x-hidden">
        {/* Mobile header */}
        <header className="lg:hidden h-14 bg-sidebar text-sidebar-foreground flex items-center justify-between px-4 sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <button onClick={() => setMobileOpen(true)} className="p-2 -mr-1">
              <Menu className="w-5 h-5" />
            </button>
            <img src="https://base44.app/api/apps/6a1d5a36316988d9f113f88e/files/mp/public/6a1d5a36316988d9f113f88e/e07d42dc38391f279dff45ae14adef04_logo.png" alt="Workies Service" className="w-9 h-9 rounded-lg object-cover shrink-0" />
            <span className="font-semibold text-sm">Workies AIO</span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => navigate("/room-booking")} className="h-8 text-xs gap-1 bg-blue-600 text-white hover:bg-blue-700">
              <Plus className="w-3.5 h-3.5" />חדר
            </Button>
            <Button size="sm" onClick={() => navigate("/tickets/new")} className="h-8 text-xs gap-1">
              <Plus className="w-3.5 h-3.5" />קריאה
            </Button>
          </div>
        </header>

        {viewAs && <PreviewBanner name={viewAs.name} />}
        <main className="p-3 sm:p-4 md:p-6 max-w-[1400px] mx-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>);

}