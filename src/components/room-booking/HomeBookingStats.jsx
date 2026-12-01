import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { bookingApi, ymd } from "@/lib/roomBooking";
import BookingStats from "@/components/room-booking/BookingStats";
import PreviewBanner from "@/components/room-booking/PreviewBanner";
import { useViewAs } from "@/lib/viewAs";

// Personal room-booking summary for the home dashboard.
export default function HomeBookingStats() {
  const today = ymd(new Date());
  const viewAs = useViewAs();
  const { data } = useQuery({ queryKey: ["room-calendar", today, today, viewAs?.id], queryFn: () => bookingApi("calendar", { from: today, to: today }) });
  if (!data) return null;
  return (
    <section className="w-full max-w-3xl text-right space-y-3" aria-label="החדרים שלי">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">החדרים שלי</h2>
        <Link to="/room-booking" className="text-sm text-blue-600 font-medium hover:underline">ליומן החדרים</Link>
      </div>
      {data.me.preview && <PreviewBanner name={data.me.name} />}
      <BookingStats data={data} />
    </section>
  );
}