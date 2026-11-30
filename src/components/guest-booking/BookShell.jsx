import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const LOGO = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/1c0d76342_1.png";

export default function BookShell({ steps = [], current = 0, children }) {
  return (
    <div dir="rtl" className="landing-font min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
          <img src={LOGO} alt="Workies" className="h-9 w-auto" />
          <div>
            <p className="font-bold leading-tight">הזמנת חלל</p>
            <p className="text-xs text-muted-foreground">וורקיז באר שבע</p>
          </div>
        </div>
      </header>
      {steps.length > 0 && (
        <ol className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-5 pt-6 text-sm">
          {steps.map((label, i) => (
            <li key={label} className="flex shrink-0 items-center gap-2">
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                i < current && "border-primary bg-primary text-primary-foreground",
                i === current && "border-foreground bg-foreground text-background",
                i > current && "border-border text-muted-foreground")}>
                {i < current ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn(i === current ? "font-semibold" : "text-muted-foreground", i !== current && "hidden sm:inline")}>{label}</span>
              {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-border sm:w-10" />}
            </li>
          ))}
        </ol>
      )}
      <main className="mx-auto max-w-5xl px-5 py-8 md:py-10">{children}</main>
    </div>
  );
}