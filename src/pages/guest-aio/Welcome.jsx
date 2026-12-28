import { Link } from "react-router-dom";
import { ArrowLeft, CalendarCheck, UserRound } from "lucide-react";
import AioShell, { MEMBER_PATH } from "@/components/guest-aio/AioShell";
import { useContent } from "@/lib/guestAio";

const card = "group flex w-full items-center gap-4 rounded-2xl border p-5 text-right shadow-sm transition md:p-6";

// The first page of the service link: it sends a guest to booking and a customer of the complex to the personal area.
export default function Welcome() {
  const content = useContent();
  const texts = content.data?.texts;
  return (
    <AioShell contact={content.data?.contact} texts={texts} hideMember>
      <section className="mx-auto max-w-2xl space-y-6 py-4 md:py-10">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">Workies באר שבע</h1>
          <p className="text-base text-muted-foreground md:text-lg">חדרי ישיבות, משרדים לפי שעה או ליום ואולמות לאירועים, בהזמנה אונליין</p>
        </div>
        <Link to="/book-new" className={`${card} border-primary bg-primary text-primary-foreground hover:opacity-95`}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15"><CalendarCheck className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-bold md:text-2xl">הזמנת חדר ישיבות או משרד</span>
            <span className="block text-sm opacity-90">לאורחים וללקוחות חדשים: בוחרים חדר ישיבות או משרד ומועד, משלמים ומקבלים אישור</span>
          </span>
          <ArrowLeft className="h-6 w-6 shrink-0 transition group-hover:-translate-x-1" />
        </Link>
        <Link to={MEMBER_PATH} className={`${card} border-border bg-card hover:bg-muted`}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted"><UserRound className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-bold">כניסה לאזור האישי</span>
            <span className="block text-sm text-muted-foreground">ללקוחות המתחם: הזמנת חדרים, קריאות שירות ועוד</span>
          </span>
          <ArrowLeft className="h-5 w-5 shrink-0 text-muted-foreground transition group-hover:-translate-x-1" />
        </Link>
      </section>
    </AioShell>
  );
}
