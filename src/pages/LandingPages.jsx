import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Users, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { canManageLeads } from "@/lib/permissions";
import LandingDashboard from "@/components/landing/LandingDashboard";
import BookingShareCard from "@/components/landing/BookingShareCard";

export default function LandingPages() {
  const navigate = useNavigate();
  const { data: user, isPending } = useQuery({ queryKey: ["landing-manager"], queryFn: () => base44.auth.me() });
  if (isPending) return <p role="status" className="py-12 text-center">טוענים…</p>;
  if (!canManageLeads(user)) return <Navigate to="/" replace />;
  return <div dir="rtl" className="w-full min-w-0 max-w-5xl mx-auto space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold">עמודי נחיתה</h1><p className="text-muted-foreground mt-1">לחיצה על עמוד פותחת את אזור הניהול שלו.</p></div>
      <div className="flex flex-wrap gap-2">
        {user.role === "admin" && <Button asChild variant="outline" className="min-h-11 gap-2"><Link to="/landing-pages/client-logos"><Images className="w-4 h-4" />לוגואים של לקוחות</Link></Button>}
        <Button asChild variant="outline" className="min-h-11 gap-2"><Link to="/mailing-lists"><Users className="w-4 h-4" />רשימות תפוצה</Link></Button>
      </div>
    </div>
    <LandingDashboard onSelect={(campaign, status) => navigate(`/landing-pages/${campaign}${status ? `?status=${status}` : ""}`)} />
    <section aria-label="טיוטות" className="space-y-2"><h2 className="text-sm font-bold text-muted-foreground">טיוטות</h2>
      <Link to="/claude-marketing" target="_blank" className="flex items-center justify-between gap-3 rounded-xl border border-dashed p-4 min-h-11 hover:text-primary"><span className="font-bold text-sm">שיווק עם Claude · סדרת 4 מפגשים</span><span className="text-xs text-muted-foreground">טיוטה · לא פורסם</span></Link>
    </section>
    <BookingShareCard />
  </div>;
}