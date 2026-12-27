import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import NavCopyLink from "@/components/layout/NavCopyLink";

// A sidebar link. With a submenu, the arrow opens and closes it.
export default function NavItem({ item, active, onNavigate, sub, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <div className={cn(
        "flex items-center rounded-lg text-sm transition-colors",
        active ? "bg-sidebar-accent text-primary font-semibold" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
      )}>
        <Link to={item.path} onClick={onNavigate} className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5">
          <item.icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </Link>
        {item.copyUrl && <NavCopyLink url={item.copyUrl} label={item.label} />}
        {sub && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "צמצום תפריט משנה" : "הרחבת תפריט משנה"} className="p-2 ml-1 rounded-md hover:bg-sidebar-accent">
            <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>
      {sub && open && sub}
    </div>
  );
}