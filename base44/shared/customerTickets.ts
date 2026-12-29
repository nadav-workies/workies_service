// Service calls of an identified customer. The server decides who opened them, for which company, and their status.

const TEXT = {
  ticket_type: 80, issue_description: 3000, area: 60, notes: 2000, sla_label: 60, room_number: 20, room_label: 80, room_area: 80,
  public_area_key: 60, public_area_label: 160, request_type: 80, phone: 30,
};
const PRIORITIES = ['רגילה', 'בינונית', 'גבוהה', 'קריטית'];
const LOCATIONS = ['room', 'openspace', 'event', 'public_area', 'none'];
const DATES = ['sla_start_at', 'sla_deadline', 'sla_warning_at'];
// Prices including VAT, as listed on the printing screen. The amount never comes from the request.
const PRINTING = {
  printing_50: { credits: 50, amount: 59, bw: 200, color: 71 }, printing_100: { credits: 100, amount: 118, bw: 400, color: 142 },
  printing_200: { credits: 200, amount: 236, bw: 800, color: 285 }, printing_500: { credits: 500, amount: 590, bw: 2000, color: 714 },
};
const VIEW = [
  'id', 'ticket_number', 'ticket_type', 'quick_ticket_id', 'customer_name', 'room_number', 'room_label', 'room_area', 'public_area_label', 'location_type', 'phone',
  'issue_description', 'area', 'priority', 'status', 'notes', 'assigned_to', 'opened_at', 'opened_at_ms', 'closed_at', 'sla_minutes', 'sla_label', 'sla_deadline', 'sla_deadline_ms',
  'sla_start_at', 'sla_start_at_ms', 'no_sla', 'exclude_from_sla', 'treatment_deadline', 'treatment_deadline_ms', 'treatment_deadline_locked', 'treatment_started_at', 'resolution_summary',
  'customer_attachments', 'resolution_attachments', 'feedback_rating', 'feedback_comment', 'is_printing_package_request', 'printing_package_name', 'printing_package_payment_amount',
  'printing_package_credit_value', 'printing_billing_method', 'archived', 'is_test_data', 'created_by_name', 'created_date', 'update_history',
];

const clean = (v, max) => String(v ?? '').trim().slice(0, max);
const bad = (message, status = 400) => Object.assign(new Error(message), { portalStatus: status });
export const viewTicket = (t) => Object.fromEntries(VIEW.filter((k) => t[k] !== undefined && t[k] !== null).map((k) => [k, t[k]]));

function files(list) {
  return (Array.isArray(list) ? list : []).slice(0, 5).filter((f) => /^https:\/\/([\w-]+\.)*(base44\.com|base44\.app)\//.test(String(f?.file_url || '')))
    .map((f) => ({ file_url: String(f.file_url).slice(0, 600), file_name: clean(f.file_name, 150), file_type: clean(f.file_type, 80), uploaded_at: new Date().toISOString() }));
}

export async function listTickets(sr, device) {
  const { items } = await sr.entities.ServiceTicket.filter({ customer_key: device.customer_key }, { limit: 200, sort: '-created_date' });
  return items.filter((t) => !t.is_test_data).map(viewTicket);
}

export async function ownTicket(sr, device, id) {
  const t = id ? await sr.entities.ServiceTicket.get(String(id)).catch((e) => (e.status === 404 || e.status === 400 ? null : Promise.reject(e))) : null;
  if (!t || !t.customer_key || t.customer_key !== device.customer_key) throw bad('הקריאה לא נמצאה', 404);
  return t;
}

export async function createTicket(sr, device, input) {
  const since = new Date(Date.now() - 3_600_000).toISOString();
  if (await sr.entities.ServiceTicket.count({ customer_key: device.customer_key, created_date: { $gte: since } }) >= 15) throw bad('נפתחו הרבה קריאות בשעה האחרונה. לפנייה נוספת, פנו לקבלה.', 429);
  const data = {};
  for (const [k, max] of Object.entries(TEXT)) if (input[k]) data[k] = clean(input[k], max);
  const quick = String(input.quick_ticket_id ?? '');
  if (/^[\w-]{1,40}$/.test(quick)) data.quick_ticket_id = input.quick_ticket_id;
  data.priority = PRIORITIES.includes(input.priority) ? input.priority : 'רגילה';
  data.location_type = LOCATIONS.includes(input.location_type) ? input.location_type : 'none';
  const minutes = Number(input.sla_minutes);
  if (minutes > 0 && minutes <= 10_080) {
    data.sla_minutes = minutes;
    for (const k of DATES) {
      const ms = Number(input[`${k}_ms`]);
      if (Math.abs(ms - Date.now()) < 30 * 86_400_000) { data[k] = new Date(ms).toISOString(); data[`${k}_ms`] = ms; }
    }
  }
  const pack = input.is_printing_package_request ? PRINTING[input.printing_package_id] : null;
  if (input.is_printing_package_request) {
    if (!pack) throw bad('חבילת ההדפסה לא נמצאה');
    const monthly = input.printing_billing_method === 'monthly_account' && !!device.office_number;
    Object.assign(data, {
      ticket_type: 'עדכון חבילת הדפסה', request_type: 'printing_package_update', is_printing_package_request: true, area: 'אחר', priority: 'קריטית',
      printing_package_id: input.printing_package_id, printing_package_name: `${pack.credits} קרדיטים`, printing_package_payment_amount: pack.amount,
      printing_package_credit_value: pack.credits, printing_package_bw_pages: pack.bw, printing_package_color_pages: pack.color,
      printing_billing_method: monthly ? 'monthly_account' : 'manual_payment', printing_customer_acknowledged: true, printing_customer_notes: clean(input.printing_customer_notes, 1000),
    });
    data.issue_description = `בקשה לטעינת חבילת הדפסה\n\nלקוח: ${device.company_name}\nמשרד: ${device.office_number || 'לא משויך'}\nחבילה: ${pack.credits} קרדיטים\nעלות: ₪${pack.amount} כולל מע״מ\nאופן חיוב: ${monthly ? 'הוספה לחשבון השכירות החודשי' : 'תשלום ידני מול הלקוח'}\nהערות: ${data.printing_customer_notes || 'אין'}`;
  }
  if (!data.issue_description || !data.area) throw bad('חסר תיאור או אזור לקריאה');
  const now = new Date();
  const who = device.person_name || device.company_name;
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: '2-digit', month: '2-digit', day: '2-digit' }).format(now).split('/').reverse().join('');
  return sr.entities.ServiceTicket.create({
    ...data, customer_attachments: files(input.customer_attachments), customer_name: device.company_name, email: device.email || '', phone: data.phone || device.phone || '',
    ticket_number: `WK-${day}-${1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)}`,
    status: pack ? 'ממתין לטעינת חבילת הדפסה' : 'פתוחה', opened_at: now.toISOString(), opened_at_ms: now.getTime(),
    sla_breached: false, customer_response_sent: false, manager_alert_sent: false, sla_reminder_sent: false, sla_breach_alert_sent: false,
    source_system: 'Base44-ServiceTickets', aio_ready: true, customer_key: device.customer_key, contact_email: device.email || '', created_by_name: who,
    update_history: [{ date: now.toISOString(), action: pack ? 'בקשת חבילת הדפסה נפתחה' : 'קריאה נפתחה', user: who, note: '' }],
  });
}

const CLOSED = ['נסגרה', 'הושלם', 'בוטל'];
export async function addNote(sr, device, id, text) {
  const t = await ownTicket(sr, device, id);
  const note = clean(text, 1500);
  if (!note) throw bad('ההערה ריקה');
  if (CLOSED.includes(t.status)) throw bad('הקריאה כבר סגורה', 409);
  if ((t.update_history || []).length >= 200) throw bad('אי אפשר להוסיף עוד הערות לקריאה הזו. פנו לקבלה.', 409);
  return sr.entities.ServiceTicket.update(t.id, { update_history: [...(t.update_history || []), { date: new Date().toISOString(), action: 'הערה', user: device.person_name || device.company_name, note }] });
}

export async function rateTicket(sr, device, id, rating, comment) {
  const t = await ownTicket(sr, device, id);
  const n = Number(rating);
  if (!Number.isInteger(n) || n < 1 || n > 10) throw bad('יש לבחור דירוג בין 1 ל-10');
  if (t.feedback_rating) throw bad('הקריאה כבר דורגה', 409);
  const at = new Date().toISOString();
  const text = clean(comment, 1500);
  await sr.entities.ServiceFeedback.create({ ticket_id: t.id, ticket_number: t.ticket_number, customer_email: device.email || '', customer_name: device.company_name, rating: n, comment: text, submitted_at: at });
  return sr.entities.ServiceTicket.update(t.id, { feedback_rating: n, feedback_comment: text, feedback_submitted_at: at });
}
