import { useQueryClient } from "@tanstack/react-query";
import { Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setViewAs } from "@/lib/viewAs";

export default function PreviewBanner({ name }) {
  const qc = useQueryClient();
  const exit = () => {
    setViewAs(null);
    qc.invalidateQueries({ queryKey: ["room-calendar"] });
    qc.invalidateQueries({ queryKey: ["room-history"] });
  };
  return (
    <div className="sticky top-0 z-20 flex items-center gap-3 rounded-xl bg-blue-600 text-white px-4 py-3" role="status">
      <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0 text-sm">
        <p className="font-semibold truncate">צפייה כלקוח: {name}</p>
        <p className="text-white/85 text-xs">הזמנות, ביטולים ורכישות לא נשמרים. ההודעות מוצגות כפי שהלקוח היה רואה אותן.</p>
      </div>
      <Button size="sm" variant="secondary" className="h-9 shrink-0 bg-white text-blue-700 hover:bg-white/90" onClick={exit}>
        <X className="w-4 h-4" />יציאה
      </Button>
    </div>
  );
}