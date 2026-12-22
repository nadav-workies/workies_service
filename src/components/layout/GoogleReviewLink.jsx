import { useState } from "react";
import { Star, Copy, Check, ExternalLink } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

const URL = "https://g.page/r/CfHCiTs_vTSMEBM/review";

// Quick access to the Google review link: open it or copy it to share.
export default function GoogleReviewLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(URL);
    setCopied(true);
    toast({ title: "קישור הדירוג הועתק" });
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="mx-2 mb-2 flex items-center gap-1 rounded-lg bg-sidebar-accent p-1">
      <a href={URL} target="_blank" rel="noopener noreferrer" className="flex min-h-10 flex-1 items-center gap-2 rounded-md px-2 text-sm hover:bg-sidebar">
        <Star className="h-4 w-4 text-primary" />
        <span className="flex-1">דירוג בגוגל</span>
        <ExternalLink className="h-3.5 w-3.5 opacity-60" />
      </a>
      <button onClick={copy} title="העתקת הקישור" aria-label="העתקת קישור הדירוג" className="grid h-10 w-10 place-items-center rounded-md hover:bg-sidebar">
        {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}