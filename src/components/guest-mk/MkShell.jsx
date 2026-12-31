import { useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSpaces, useSpace, safeHtml } from "@/lib/guestAio";
import { withPolicy, LOGO, servicePhone } from "@/components/guest-mk/mkUtil";
import { ACCESSIBILITY_STATEMENT_URL } from "@/components/a11y/AccessibilityMenu";
import "@/components/guest-mk/mk.css";

// Where customers of the complex go. Until sign-in by AIO code is built, this is the room booking that asks for the Base44 sign-in.
export const MEMBER_PATH = "/room-booking";
const prose = "space-y-2 text-sm leading-relaxed [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-bold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5 [&_a]:underline";
const userIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#040308" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);

// The frame of the guest booking screens: a black header with the Workies logo, as on the Workies site and the service app, the page, and a light footer.
export default function MkShell({ children, onHome, texts, contact }) {
  const [open, setOpen] = useState(null);
  const catalog = useSpaces();
  const info = useSpace(catalog.data?.spaces?.[0]?.spaceId);
  const terms = withPolicy(info.data?.terms || []);
  const given = texts?.accessibilityUrl || ACCESSIBILITY_STATEMENT_URL || "";
  const access = /^https:\/\//.test(given) ? given : null;
  return (
    <div dir="rtl" className="mk">
      <a href="#main" className="mk-skip">דלגו לתוכן</a>
      <header style={{ background: "#000", color: "#fff" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 24px", minHeight: "64px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "24px" }}>
          <button type="button" onClick={onHome} aria-label="Workies · דף הבית של ההזמנות" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px", padding: 0 }}>
            {/* The logo file is a black square with the wordmark in its middle: only the wordmark is shown. */}
            <span style={{ position: "relative", display: "block", width: "110px", height: "52px", overflow: "hidden" }}>
              <img src={LOGO} alt="Workies באר שבע" width="140" height="140" style={{ position: "absolute", width: "140px", height: "140px", maxWidth: "none", top: "-52px", right: "-17px" }} />
            </span>
          </button>
          <nav aria-label="ניווט ראשי" style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
            <button type="button" className="nav nav-on" onClick={onHome} aria-current="page">הזמנת חדר</button>
            <Link className="nav" to={MEMBER_PATH} style={{ textDecoration: "none" }}>ההזמנות שלי</Link>
          </nav>
          <div style={{ marginInlineStart: "auto", display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <Link to={MEMBER_PATH} className="btn-h" style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "#FFC55A", color: "#040308", borderColor: "#FFC55A", fontWeight: 600, textDecoration: "none" }}>
              {userIcon}כניסה לאזור האישי שלי
            </Link>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} style={{ flex: 1, width: "100%", maxWidth: "1200px", margin: "0 auto", padding: "32px 24px 64px", outline: "none" }}>{children}</main>
      <footer style={{ borderTop: "1px solid #E6E6E1", background: "#fff" }}>
        <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "18px 24px", display: "flex", flexWrap: "wrap", gap: "8px 20px", fontSize: "13px", color: "#6B7280", alignItems: "center" }}>
          {terms.map((t) => (
            <button key={t.termId} type="button" onClick={() => setOpen(t)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "#0F1B2D", textDecoration: "underline", fontSize: "13px" }}>{t.title}</button>
          ))}
          {access && <a href={access} target="_blank" rel="noreferrer">הצהרת נגישות</a>}
          <span style={{ marginInlineStart: "auto", display: "flex", flexWrap: "wrap", gap: "4px 14px", alignItems: "center" }}>
            {servicePhone(contact) && <span>שירות לקוחות: <a href={`tel:${servicePhone(contact)}`} dir="ltr" style={{ color: "#0F1B2D" }}>{servicePhone(contact)}</a></span>}
            {contact?.email && <a href={`mailto:${contact.email}`} dir="ltr" style={{ color: "#0F1B2D" }}>{contact.email}</a>}
            <span>Workies באר שבע</span>
          </span>
        </div>
      </footer>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir="rtl" className="max-h-[85vh] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogHeader className="pr-6 text-right sm:text-right"><DialogTitle>{open?.title}</DialogTitle></DialogHeader>
          <div className={prose} dangerouslySetInnerHTML={{ __html: safeHtml(open?.html) }} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
