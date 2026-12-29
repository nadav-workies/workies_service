import { useSyncExternalStore } from "react";
import { base44 } from "@/api/base44Client";
import { hasDevice, loadCustomer } from "@/lib/customerSession";

// Staff "view as customer" mode for the whole app. Kept for the browser tab only.
// While it is on, every screen gets a regular customer's profile, so menus and pages show what that customer sees.
// The server still knows the real staff user: only the booking service acts as the customer, and saves nothing.
const KEY = "rb_view_as";
const listeners = new Set();
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
let current = read();

const realMe = base44.auth.me.bind(base44.auth);
base44.auth.me = async (...args) => {
  let signedIn = true;
  try { signedIn = !!localStorage.getItem("base44_access_token"); } catch { /* storage is blocked: ask the server */ }
  // A customer identified by code has no Base44 account. Staff always stay themselves.
  if (hasDevice()) {
    const account = signedIn ? await realMe(...args).catch((e) => (e.status === 401 ? null : Promise.reject(e))) : null;
    if (!account || account.role === "user") {
      const customer = await loadCustomer();
      if (customer) return customer;
    }
  }
  const u = await realMe(...args);
  if (!current || !["admin", "manager"].includes(u?.role)) return u;
  if (current.guest) return { ...u, role: "user", internal_role: null, account_type: "guest", default_room_number: null };
  return { ...u, role: "user", internal_role: null, full_name: current.name, default_room_number: current.room || u.default_room_number };
};
export const viewAsGuest = () => !!current?.guest;

// Switching reloads the app so every screen starts fresh with the right profile.
export function setViewAs(v) {
  current = v;
  if (v) sessionStorage.setItem(KEY, JSON.stringify(v));
  else sessionStorage.removeItem(KEY);
  listeners.forEach((l) => l());
  window.location.assign(v ? "/" : "/room-booking");
}
export const viewAsId = () => current?.id;
export const useViewAs = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => current);