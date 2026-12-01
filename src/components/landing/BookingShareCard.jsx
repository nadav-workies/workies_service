import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Check, Copy, Eye, EyeOff, ExternalLink, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { guestApi } from "@/lib/guestBooking";
import { bookUrl, embedCode } from "@/lib/bookLink";
import BookingEmbedPreview from "@/components/landing/BookingEmbedPreview";

// Share or embed the public booking page, for all spaces or one space.
export default function BookingShareCard() {
  const [spaceId, setSpaceId] = useState("");
  const [source, setSource] = useState("");
  const [copied, setCopied] = useState("");
  const [preview, setPreview] = useState(false);
  const { data } = useQuery({ queryKey: ["guest-config"], queryFn: () => guestApi("config") });
  const spaces = data?.spaces || [];
  const name = spaces.find((s) => s.id === spaceId)?.name;
  const url = bookUrl({ spaceId, source });
  const code = embedCode(bookUrl({ spaceId, source, embed: true }));
  const copy = async (text, what) => { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(""), 1500); };
  const CopyIcon = ({ what }) => (copied === what ? <Check /> : <Copy />);

  return (
    <section className="rounded-xl border bg-card p-5 space-y-4 min-w-0" aria-label="הזמנת חללים אונליין">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700"><CalendarCheck className="h-5 w-5" /></span>
        <div><h2 className="text-xl font-bold">הזמנת חללים אונליין</h2><p className="text-muted-foreground mt-1">קישור ללקוח חיצוני וקוד להטמעה באתר החברה או בעמוד נחיתה.</p></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-medium">חלל
          <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} className="h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm">
            <option value="">כל החללים</option>
            {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="space-y-1.5 text-sm font-medium">מקור (UTM), לא חובה
          <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="website" dir="ltr" maxLength={60} className="h-11" />
        </label>
      </div>
      <Input aria-label="קישור להזמנה" value={url} readOnly dir="ltr" className="h-11" onFocus={(e) => e.target.select()} />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => copy(url, "link")} className="min-h-11"><CopyIcon what="link" />העתקת קישור</Button>
        <Button asChild variant="outline" className="min-h-11"><a href={`https://wa.me/?text=${encodeURIComponent(`הזמנת ${name || "חלל"} בוורקיז באר שבע: ${url}`)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />שיתוף בוואטסאפ</a></Button>
        <Button asChild variant="outline" className="min-h-11"><a href={bookUrl({ spaceId, source, relative: true })} target="_blank" rel="noopener noreferrer"><ExternalLink />פתיחת העמוד</a></Button>
      </div>
      <div className="space-y-2 border-t pt-4">
        <h3 className="font-semibold">קוד הטמעה</h3>
        <Textarea aria-label="קוד הטמעה" value={code} readOnly dir="ltr" rows={4} className="font-mono text-xs" onFocus={(e) => e.target.select()} />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => copy(code, "code")} className="min-h-11"><CopyIcon what="code" />העתקת קוד</Button>
          <Button variant="outline" onClick={() => setPreview(!preview)} className="min-h-11">{preview ? <EyeOff /> : <Eye />}{preview ? "סגירת התצוגה" : "תצוגה מקדימה"}</Button>
        </div>
        {preview && <BookingEmbedPreview src={bookUrl({ spaceId, source: "", embed: true, relative: true })} />}
      </div>
    </section>
  );
}