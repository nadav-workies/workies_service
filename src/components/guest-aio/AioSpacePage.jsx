import { Users } from "lucide-react";
import AioGallery from "@/components/guest-aio/AioGallery";
import AioIncluded from "@/components/guest-aio/AioIncluded";
import AioCalendar from "@/components/guest-aio/AioCalendar";
import AioField from "@/components/guest-aio/AioField";

export default function AioSpacePage({ space, texts, sel, onSel, people, onPeople, title, onTitle, error, onQuote }) {
  const at = (field) => (error?.field === field ? error.message : null);
  return (
    <div className="min-w-0 space-y-6">
      <AioGallery images={space.images} name={space.name} />
      <div>
        <p className="text-xs font-medium text-muted-foreground">{space.typeLabel}</p>
        <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">{space.name}</h1>
        {space.subtitle && <p className="mt-1 text-sm text-muted-foreground md:text-base">{space.subtitle}</p>}
        {space.capacity ? <p className="mt-2 flex items-center gap-1.5 text-sm"><Users className="h-4 w-4" />עד {space.capacity} אנשים</p> : null}
      </div>
      {space.description && <p className="whitespace-pre-line text-sm leading-relaxed">{space.description}</p>}
      {space.approvalRequired && <p role="note" className="rounded-xl bg-accent p-3 text-sm font-medium text-accent-foreground">ההזמנה מאושרת אחרי שהצוות בודק אותה</p>}
      <AioIncluded space={space} texts={texts} />
      <AioCalendar space={space} sel={sel} onSel={onSel} texts={texts} onQuote={onQuote} />
      {error && !at("participants") && !at("title") && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error.message}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <AioField label="משתתפים" type="number" inputMode="numeric" min={1} value={people} onChange={(e) => onPeople(e.target.value)} error={at("participants")} />
        <AioField label="כותרת הפגישה (לא חובה)" maxLength={120} value={title} onChange={(e) => onTitle(e.target.value)} error={at("title")} />
      </div>
    </div>
  );
}