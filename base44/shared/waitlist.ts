import { EMAIL_CAMPAIGNS } from './campaignEmails.ts';

// Seats are taken by everyone who registered, is relevant, did not cancel and is not waiting.
const ACTIVE = { status: { $ne: 'not_relevant' }, rsvp_status: { $ne: 'not_attending' } };

export async function waitlistState(base44, campaign) {
  const { entity, capacity } = EMAIL_CAMPAIGNS[campaign];
  const db = base44.asServiceRole.entities[entity];
  const [seats, waiting] = await Promise.all([
    db.filter({ ...ACTIVE, waitlisted: { $ne: true } }, { sort: 'created_date', limit: 200 }),
    db.filter({ ...ACTIVE, waitlisted: true }, { sort: 'created_date', limit: 200 }),
  ]);
  return { capacity, seats: seats.items, waiting: waiting.items, full: waiting.items.length > 0 || seats.items.length >= capacity };
}

// Called right after a lead is saved, so two people who register together cannot both take the last seat.
// While anyone is waiting, newcomers join the end of the list.
export async function belongsInWaitlist(base44, campaign, leadId) {
  const { capacity, seats, waiting } = await waitlistState(base44, campaign);
  return waiting.length > 0 || seats.findIndex((l) => l.id === leadId) >= capacity;
}
