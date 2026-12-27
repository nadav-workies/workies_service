import { Copy, ExternalLink, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { spaceUrl } from "@/lib/spacesCatalog";

export default function CatalogShareButtons({ space }) {
  const url = spaceUrl(space?.id);
  const text = space ? `${space.name} בוורקיז באר שבע, עם תמונות, סרטון ומפרט: ${url}` : `קטלוג החללים של וורקיז באר שבע: חדרי ישיבות, כיתות והאיוונטור, עם תמונות, סרטונים ומפרט: ${url}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast({ title: "הקישור הועתק" }); }
    catch { toast({ title: "ההעתקה לא הצליחה", description: url }); }
  };
  return <div className="flex flex-wrap gap-2">
    <Button onClick={copy} className="min-h-11"><Copy />העתקה</Button>
    <Button asChild variant="outline" className="min-h-11"><a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />וואטסאפ</a></Button>
    <Button asChild variant="outline" className="min-h-11"><a href={space ? `/catalog#${space.id}` : "/catalog"} target="_blank" rel="noopener noreferrer"><ExternalLink />פתיחה</a></Button>
  </div>;
}
