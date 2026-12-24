import { cn } from "@/lib/utils";

// What comes with the space. An item at extra cost has a dashed frame, and the note below explains it.
export default function AioIncluded({ space, texts }) {
  const items = [
    ...(space.amenities || []).map((a) => ({ name: a.name, paid: !!a.paid })),
    ...(space.included || []).map((name) => ({ name, paid: false })),
  ];
  if (!items.length) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold">מה כלול</h2>
      <ul className="flex flex-wrap gap-2">
        {items.map((item, i) => (
          <li key={item.name + i} className={cn("rounded-xl px-3 py-2 text-sm", item.paid ? "border border-dashed border-foreground/60" : "bg-muted")}>{item.name}</li>
        ))}
      </ul>
      {items.some((i) => i.paid) && texts.paidAmenityHint && <p className="text-xs text-muted-foreground">{texts.paidAmenityHint}</p>}
    </section>
  );
}