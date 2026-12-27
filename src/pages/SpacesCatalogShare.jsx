import { useEffect, useState } from "react";
import { Images, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { canManageLeads } from "@/lib/permissions";
import { SPACES, imageUrl, spaceUrl } from "@/lib/spacesCatalog";
import CatalogShareButtons from "@/components/catalog/CatalogShareButtons";

// Staff screen: one link to the whole catalog, and a direct link to each space, ready to send to a customer.
export default function SpacesCatalogShare() {
  const [user, setUser] = useState(null);
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);
  if (!user) return <div className="py-20 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (!canManageLeads(user)) return <div className="text-center py-20 text-muted-foreground">אין הרשאה לצפות בדף זה</div>;
  return <div className="space-y-5" dir="rtl">
    <div>
      <h1 className="text-xl font-bold flex items-center gap-2"><Images className="w-5 h-5" />קטלוג חללים</h1>
      <p className="text-muted-foreground text-sm mt-1">קישור לשליחה ללקוח שמתעניין בחדר ישיבות, בכיתה או באיוונטור</p>
    </div>
    <div className="rounded-xl border bg-card p-5 space-y-3">
      <h2 className="text-lg font-bold">הקטלוג המלא</h2>
      <p dir="ltr" className="text-sm text-muted-foreground text-right break-all">{spaceUrl()}</p>
      <CatalogShareButtons />
    </div>
    <h2 className="text-lg font-bold">קישור ישיר לחלל</h2>
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {SPACES.map((s) => <div key={s.id} className="rounded-xl border bg-card overflow-hidden">
        <img src={imageUrl(s.photos[0])} alt="" loading="lazy" className="w-full h-32 object-cover" />
        <div className="p-4 space-y-3">
          <p className="font-bold flex justify-between gap-2"><span>{s.name}</span><span className="text-muted-foreground font-medium">עד {s.capacity}</span></p>
          <CatalogShareButtons space={s} />
        </div>
      </div>)}
    </div>
  </div>;
}
