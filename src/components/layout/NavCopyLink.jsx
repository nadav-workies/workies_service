import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

// Quick copy of a public link, straight from its menu item.
export default function NavCopyLink({ url, label }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch { toast({ title: "ההעתקה לא הצליחה", description: url }); return; }
    setCopied(true);
    toast({ title: "הקישור הועתק, אפשר לשלוח ללקוח" });
    setTimeout(() => setCopied(false), 2000);
  };
  return <button type="button" onClick={copy} title={`העתקת קישור: ${label}`} aria-label={`העתקת קישור: ${label}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-md hover:bg-sidebar-accent">
    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
  </button>;
}
