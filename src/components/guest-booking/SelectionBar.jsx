import { Button } from "@/components/ui/button";

// Stays at the bottom of the screen while choosing, with the choice and the next step.
export default function SelectionBar({ title, note, cta, disabled, onClick }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 flex items-center gap-3 border-t border-border bg-card/95 px-5 py-3 shadow-[0_-8px_24px_-16px_rgba(0,0,0,0.35)] backdrop-blur sm:bottom-4 sm:mx-0 sm:rounded-2xl sm:border">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{title}</p>
        {note && <p className="truncate text-xs text-muted-foreground">{note}</p>}
      </div>
      <Button disabled={disabled} onClick={onClick} className="h-12 shrink-0 rounded-xl px-6 text-base font-semibold">{cta}</Button>
    </div>
  );
}