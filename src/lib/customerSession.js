import { base44 } from "@/api/base44Client";
import { WORKIES_ROOMS } from "@/lib/workiesRooms";

// A customer identified by an AIO code. The device keeps a random key; who it belongs to is always asked from the server.
const KEY = "wk_customer_device";
const CONTACT = "wk_customer_contact";
const BACK = "wk_after_identify";
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* storage is blocked: the customer stays signed in until the page closes */ } },
};
let token = store.get(KEY);
let loading = null;

// Functions that serve customers get the device key with every call.
const WITH_DEVICE = ["customerPortal", "spaceBooking", "bookingEmails", "ticketNotifications"];
const invoke = base44.functions.invoke.bind(base44.functions);
base44.functions.invoke = (name, payload, ...rest) => invoke(name, token && WITH_DEVICE.includes(name) ? { ...payload, device_token: token } : payload, ...rest);

export async function portal(action, payload = {}) {
  try {
    return (await base44.functions.invoke("customerPortal", { action, ...payload })).data;
  } catch (e) {
    const err = new Error(e.response?.data?.error || "משהו השתבש. נסו שוב.");
    err.code = e.response?.data?.code;
    err.status = e.response?.status;
    throw err;
  }
}

function toUser(c) {
  const number = String(c.office || "").replace(/^\D+/, "").trim();
  const room = WORKIES_ROOMS.find((r) => r.room_number === number);
  return {
    id: `device:${c.id}`, role: "user", device: true, full_name: c.name || c.company, company: c.company, email: c.email, phone: c.phone, office: c.office,
    default_location_type: room ? "room" : "openspace", default_room_number: room?.room_number || null, default_room_label: room?.room_label || null, default_room_area: room?.room_area || null,
    birthdate: "none",
  };
}

export const hasDevice = () => !!token;
export const lastContact = () => store.get(CONTACT) || "";

// The identified customer in the shape the screens already use, or null.
export function loadCustomer() {
  if (!token) return Promise.resolve(null);
  loading ||= portal("me").then((r) => toUser(r.customer)).catch((e) => {
    loading = null;
    if (e.code !== "IDENTIFY") throw e;
    token = null;
    store.set(KEY, null);
    return null;
  });
  return loading;
}

export async function verifyCustomer(contact, code) {
  const res = await portal("verify", { contact, code });
  token = res.token;
  loading = null;
  store.set(KEY, token);
  store.set(CONTACT, contact);
}

export async function logoutCustomer() {
  await portal("logout").catch(() => {});
  token = null;
  loading = null;
  store.set(KEY, null);
  window.location.assign("/");
}

// The screen the customer was on the way to, for example a ticket opened from a room's QR code.
export const rememberPath = (path) => { try { sessionStorage.setItem(BACK, path); } catch { /* not kept */ } };
export function takePath() {
  try {
    const path = sessionStorage.getItem(BACK) || "/";
    sessionStorage.removeItem(BACK);
    return /^\/(?![/\\])/.test(path) && !path.startsWith("/login") ? path : "/";
  } catch { return "/"; }
}
