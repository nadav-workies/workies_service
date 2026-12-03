import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

// Opens a new draft and takes the user straight into step 1.
export default function NewMailingButton({ variant, size }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  async function start() {
    setBusy(true);
    try {
      const m = await base44.entities.Mailing.create({ status: "draft", step: 1 });
      nav(`/mailing/campaigns/${m.id}`);
    } catch {
      toast({ title: "לא הצלחנו לפתוח דיוור חדש", description: "נסו שוב בעוד רגע.", variant: "destructive" });
      setBusy(false);
    }
  }
  return <Button onClick={start} disabled={busy} variant={variant} size={size}>
    {busy ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Plus className="w-4 h-4 ml-1" />}פתיחת דיוור חדש
  </Button>;
}