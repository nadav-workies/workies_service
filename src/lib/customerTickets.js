import { base44 } from "@/api/base44Client";
import { portal } from "@/lib/customerSession";

// Tickets of the current user: a customer identified by code goes through the server, everyone else as before.
export const myTickets = async (user, limit) => (user.device
  ? (await portal("tickets")).tickets.slice(0, limit)
  : base44.entities.ServiceTicket.filter({ created_by_id: user.id }, "-created_date", limit));

export const openTicket = async (user, data) => (user?.device
  ? (await portal("create_ticket", { ticket: data })).ticket
  : base44.entities.ServiceTicket.create(data));

export const getTicket = async (user, id) => (user?.device
  ? portal("ticket", { id }).then((r) => [r.ticket]).catch((e) => (e.status === 404 ? [] : Promise.reject(e)))
  : base44.entities.ServiceTicket.filter({ id }));
