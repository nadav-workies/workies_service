import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { parseContact } from '../../shared/linkVerify.ts';
import { getDevice, startIdentify, verifyIdentify, endDevice, RECEPTION } from '../../shared/customerDevice.ts';
import { listTickets, ownTicket, viewTicket, createTicket, addNote, rateTicket } from '../../shared/customerTickets.ts';

// The entrance of existing customers: no Base44 account. A code from AIO opens the customer's area, and the device is remembered.

const fail = (status, error, code) => Response.json({ error, code }, { status });
const profile = (d) => ({ company: d.company_name, office: d.office_number || '', name: d.person_name || '', email: d.email || '', phone: d.phone || '', id: d.id });

// Best-effort limit per address, on top of the saved limit per phone or email.
const hits = new Map();
function limited(req) {
  const ip = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
}

export default async function (req) {
  try {
    const sr = createClientFromRequest(req).asServiceRole;
    const body = await req.json().catch(() => ({}));
    const { action } = body;

    if (action === 'start' || action === 'verify') {
      if (limited(req)) return fail(429, 'יותר מדי בקשות. נסו שוב בעוד כמה דקות.', 'RATE_LIMITED');
      const contact = parseContact(body.contact);
      if (action === 'start') {
        await startIdentify(sr, contact);
        // One answer for everyone, so the screen never reveals where a customer's email is.
        return Response.json({ ok: true, message: `אם הפרטים רשומים אצלנו, קוד אימות נשלח עכשיו למייל שבכרטיס הלקוח. ${RECEPTION}` });
      }
      const code = String(body.code || '').trim();
      if (!/^\d{4,8}$/.test(code)) return fail(400, 'יש להזין את הקוד שהתקבל במייל');
      const { token, row } = await verifyIdentify(sr, contact, code, body.device_token);
      return Response.json({ token, customer: profile(row) });
    }

    if (action === 'logout') { await endDevice(sr, body.device_token); return Response.json({ ok: true }); }

    const device = await getDevice(sr, body.device_token);
    if (!device) return fail(401, 'יש להזדהות כדי להמשיך', 'IDENTIFY');
    if (action === 'me') return Response.json({ customer: profile(device) });
    if (action === 'tickets') return Response.json({ tickets: await listTickets(sr, device) });
    if (action === 'ticket') return Response.json({ ticket: viewTicket(await ownTicket(sr, device, body.id)) });
    if (action === 'create_ticket') return Response.json({ ticket: viewTicket(await createTicket(sr, device, body.ticket || {})) });
    if (action === 'note') return Response.json({ ticket: viewTicket(await addNote(sr, device, body.id, body.text)) });
    if (action === 'rate') return Response.json({ ticket: viewTicket(await rateTicket(sr, device, body.id, body.rating, body.comment)) });
    return fail(400, 'Unknown action');
  } catch (e) {
    if (e.aio) return fail(e.status, e.message, e.code);
    if (e.linkStatus || e.portalStatus) return fail(e.linkStatus || e.portalStatus, e.message);
    console.error('customerPortal failed', e.message);
    return fail(500, 'משהו השתבש. נסו שוב בעוד רגע.');
  }
}
