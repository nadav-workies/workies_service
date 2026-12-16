import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

// Seats of an event page. slot: the date now open for registration. left: known only for its last seats. full: registration goes to the waiting list.
export default function useSeats(campaign) {
  const [seats, setSeats] = useState({ slot: 0, full: false, left: null });
  const load = useCallback(() => base44.functions.invoke("eventRsvp", { action: "status", campaign })
    .then(({ data }) => setSeats({ slot: data.slot || 0, full: !!data.full, left: data.left ?? null })).catch(() => {}), [campaign]);
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible") load(); };
    onShow();
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [load]);
  return { ...seats, reload: load };
}

export const seatsText = ({ slot, full, left }) => full ? (slot ? "שני המועדים מלאים" : "המפגש הראשון מלא") : left === 1 ? "נותר מקום אחרון" : left ? `נותרו עוד ${left} מקומות` : "";
