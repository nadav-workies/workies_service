import { cn } from "@/lib/utils";

const base = "w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

// A labelled field. A message from the server about this field appears right under it.
export default function AioField({ label, error, className, as: Tag = "input", ...props }) {
  return (
    <label className={cn("block min-w-0 space-y-1 text-xs font-medium text-muted-foreground", className)}>{label}
      <Tag aria-invalid={!!error} className={cn(base, Tag === "textarea" ? "min-h-24 py-2" : "h-11", error && "border-destructive")} {...props} />
      {error && <span role="alert" className="block text-xs font-normal text-destructive">{error}</span>}
    </label>
  );
}