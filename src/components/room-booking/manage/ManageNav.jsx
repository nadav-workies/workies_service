import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { SECTIONS } from "@/lib/bookingAdmin";

const ITEM = "w-full min-h-11 px-3 rounded-xl text-sm font-medium flex items-center justify-between gap-3 whitespace-nowrap text-right transition-colors";
const IDLE = "text-secondary-foreground/75 hover:bg-secondary-foreground/10 hover:text-secondary-foreground";
const ACTIVE = "bg-secondary-foreground/10 text-secondary-foreground shadow-[inset_-3px_0_0_hsl(var(--primary))]";

export default function ManageNav({ active, onSelect, attention }) {
  return (
    <nav aria-label="ניהול הזמנות" className="rounded-2xl bg-secondary text-secondary-foreground p-2 lg:p-3 lg:sticky lg:top-4 lg:self-start">
      <p className="hidden lg:block px-3 pt-1 pb-3 text-xs text-secondary-foreground/60">Workies · ניהול הזמנות</p>
      <ul className="flex lg:flex-col gap-1 overflow-x-auto">
        {SECTIONS.map((s) => (
          <li key={s.key} className="shrink-0">
            {s.to ? (
              <Link to={s.to} className={cn(ITEM, IDLE)}>{s.label}<span className="text-xs text-secondary-foreground/50">ליומן</span></Link>
            ) : (
              <button type="button" aria-current={active === s.key ? "page" : undefined} onClick={() => onSelect(s.key)} className={cn(ITEM, active === s.key ? ACTIVE : IDLE)}>
                {s.label}
                {s.key === "bookings" && attention > 0 && <span className="text-xs text-primary">{attention} לטיפול</span>}
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}