import TemplateStylePreview from "@/components/mailing/hub/TemplateStylePreview";
import { CONTENT_FIELDS, styleOf } from "@/lib/mailingFlow";

// The email as the style draws it, with the mailing's own text.
export default function MailingPreview({ m }) {
  const style = styleOf(m.style);
  if (!style) return <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">בחרו עמוד דיוור כדי לראות תצוגה מקדימה.</p>;
  const sample = Object.fromEntries(CONTENT_FIELDS.map((f) => [f, m[f] || ""]));
  return <div className="rounded-xl p-3" style={{ background: style.c.page }}>
    <TemplateStylePreview s={{ ...style, sample }} firstName="שם הנמען" />
  </div>;
}