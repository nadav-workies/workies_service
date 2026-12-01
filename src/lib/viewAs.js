import { useSyncExternalStore } from "react";

// Staff "view as customer" mode for the room booking area. Kept for the browser tab only.
const KEY = "rb_view_as";
const listeners = new Set();
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
let current = read();

export function setViewAs(v) {
  current = v;
  if (v) sessionStorage.setItem(KEY, JSON.stringify(v));
  else sessionStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
export const viewAsId = () => current?.id;
export const useViewAs = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => current);