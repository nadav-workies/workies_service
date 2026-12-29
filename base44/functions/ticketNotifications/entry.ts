import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getDevice } from '../../shared/customerDevice.ts';

// ─── Template renderer ────────────────────────────────────────────
const escapeHtml = (s: any) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const e = (s: any) => escapeHtml(s);

function renderTemplate(template: string, ticket: any, escape = true): string {
  if (!template) return '';
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const val = ticket[key] ?? '';
    return escape ? escapeHtml(String(val)) : String(val);
  });
}

// ─── Build HTML email ─────────────────────────────────────────────
function buildHtml(body) {
  return `<div dir="rtl" style="font-family:'Heebo',Arial,sans-serif;max-width:560px;margin:auto;color:#1a1a2e;">
    <div style="background:#0f172a;padding:16px 24px;border-radius:8px 8px 0 0;">
      <span style="color:#f97316;font-weight:bold;font-size:18px;">Workies</span>
      <span style="color:#94a3b8;font-size:12px;margin-right:8px;">קריאות שירות</span>
    </div>
    <div style="background:#fff;border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 8px 8px;">
      <p style="line-height:1.8;white-space:pre-line;">${body}</p>
    </div>
    <p style="text-align:center;font-size:11px;color:#94a3b8;margin-top:8px;">Workies AIO | מערכת קריאות שירות</p>
  </div>`;
}

// ─── Notification log ─────────────────────────────────────────────
// The ticket creator's email, looked up server-side by id (never returned to the client).
async function creatorEmail(base44, t) {
  if (t?.contact_email) return t.contact_email;
  if (!t?.created_by_id) return '';
  const users = await base44.asServiceRole.entities.User.filter({ id: t.created_by_id }).catch(() => []);
  return users[0]?.email || '';
}

async function createLog(base44, payload) {
  return base44.asServiceRole.entities.NotificationLog.create({
    source: 'tickets',
    ...payload,
    sent_at: new Date().toISOString(),
  });
}

async function logSkipped(base44, { key, ticket, reason, recipientType }) {
  return createLog(base44, {
    ticket_id: ticket?.id || '',
    ticket_number: ticket?.ticket_number || '',
    notification_key: key,
    recipient_email: '',
    recipient_type: recipientType,
    subject: '',
    status: 'skipped',
    error_message: reason,
  });
}

// ─── Get notification setting by key ─────────────────────────────
async function getSetting(base44, key) {
  const results = await base44.asServiceRole.entities.NotificationSetting.filter({ key });
  return results[0] || null;
}

// ─── Send one email and log it ────────────────────────────────────
async function sendAndLog(base44, { key, toEmail, subject, bodyHtml, ticket, recipientType }) {
  try {
    await base44.asServiceRole.integrations.Core.SendEmail({
      to: toEmail,
      subject,
      body: bodyHtml,
      is_html: true,
    });
    await createLog(base44, {
      ticket_id: ticket?.id || '',
      ticket_number: ticket?.ticket_number || '',
      notification_key: key,
      recipient_email: toEmail,
      recipient_type: recipientType,
      subject,
      status: 'sent',
    });
    return true;
  } catch (err) {
    await createLog(base44, {
      ticket_id: ticket?.id || '',
      ticket_number: ticket?.ticket_number || '',
      notification_key: key,
      recipient_email: toEmail,
      recipient_type: recipientType,
      subject,
      status: 'failed',
      error_message: err.message,
    });
    return false;
  }
}

// ─── Team alert recipients ───────────────────────────────────────
// Team alerts go only to staff who are assigned to that area in Permissions (service / collections / operations).
// No fallback to all managers: if nobody is assigned, nothing is sent.
const SERVICE = 'can_receive_service_alerts';
const COLLECTIONS = 'can_receive_collections_alerts';
const OPERATIONS = 'can_receive_operations_alerts';
const alertRecipients = (users, flag) => users.filter(u => u.role !== 'user' && u[flag] === true && u.email && !u.disabled);
const recipientsFor = async (base44, flag) => alertRecipients(await base44.asServiceRole.entities.User.list(), flag);

const getPrintingRecipients = (base44) => recipientsFor(base44, SERVICE);
const getCollectionsRecipients = (base44) => recipientsFor(base44, COLLECTIONS);
const getServiceFollowupRecipients = (base44) => recipientsFor(base44, SERVICE);

// ─── Feedback token + link ────────────────────────────────────────
// Canonical app origin — never derived from caller-controlled headers
const APP_BASE_URL = 'https://service.workies.co.il';
function getAppBaseUrl(_req) {
  return APP_BASE_URL;
}

async function ensureFeedbackFields(base44, ticket, req) {
  const token = ticket.feedback_token || crypto.randomUUID();
  const baseUrl = getAppBaseUrl(req);
  const feedbackLink = `${baseUrl}/feedback/${token}`;
  const updates = { feedback_token: token, feedback_link: feedbackLink };
  await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, updates);
  return { ...ticket, ...updates };
}

// ─── Default notification settings ───────────────────────────────
const DEFAULT_NOTIFICATION_SETTINGS = [
  { key: 'user_ticket_created', label: 'קריאתך נרשמה', recipient_type: 'user', enabled: true, subject_template: 'קריאתך נרשמה | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך נרשמה בהצלחה.\n\nמספר קריאה: {{ticket_number}}\nסוג קריאה: {{ticket_type}}\nמיקום: {{room_label}}\nסטטוס: {{status}}\n\nנעדכן אותך בהמשך הטיפול.\n\nצוות Workies', send_once: true },
  { key: 'manager_ticket_created', label: 'קריאה חדשה נפתחה', recipient_type: 'managers', enabled: true, subject_template: 'קריאת שירות חדשה נפתחה | Workies', body_template: 'נפתחה קריאת שירות חדשה.\n\nמספר קריאה: {{ticket_number}}\nלקוח: {{customer_name}}\nמיקום: {{room_label}}\nסוג קריאה: {{ticket_type}}\nדחיפות: {{priority}}\nסטטוס: {{status}}\n\nיש להיכנס למערכת להמשך טיפול.', send_once: true },
  { key: 'manager_urgent_ticket_created', label: 'קריאה דחופה נפתחה', recipient_type: 'managers', enabled: true, subject_template: 'קריאת שירות דחופה נפתחה | Workies', body_template: 'נפתחה קריאת שירות בדחיפות גבוהה.\n\nמספר קריאה: {{ticket_number}}\nלקוח: {{customer_name}}\nמיקום: {{room_label}}\nסוג קריאה: {{ticket_type}}\nדחיפות: {{priority}}\nSLA: {{sla_label}}\n\nנדרש טיפול מיידי.', send_once: true },
  { key: 'user_ticket_assigned', label: 'הקריאה שויכה לטיפול', recipient_type: 'user', enabled: true, subject_template: 'קריאת השירות שלך שויכה לטיפול | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך שויכה לטיפול.\n\nמספר קריאה: {{ticket_number}}\nאחראי טיפול: {{assigned_to}}\nסטטוס: {{status}}\n\nצוות Workies', send_once: false },
  { key: 'user_ticket_status_in_progress', label: 'הקריאה בטיפול', recipient_type: 'user', enabled: true, subject_template: 'קריאת השירות שלך בטיפול | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך נמצאת כעת בטיפול.\n\nמספר קריאה: {{ticket_number}}\nסוג קריאה: {{ticket_type}}\nסטטוס: {{status}}\n\nצוות Workies', send_once: false },
  { key: 'user_ticket_waiting', label: 'הקריאה ממתינה', recipient_type: 'user', enabled: true, subject_template: 'עדכון לגבי קריאת השירות שלך | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך נמצאת כרגע בהמתנה.\n\nמספר קריאה: {{ticket_number}}\nסטטוס: {{status}}\n\nניתן להיכנס למערכת ולהוסיף מידע במידת הצורך.\n\nצוות Workies', send_once: false },
  { key: 'user_ticket_resolved', label: 'הקריאה טופלה', recipient_type: 'user', enabled: true, subject_template: 'קריאת השירות שלך טופלה | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך סומנה כטופלה.\n\nמספר קריאה: {{ticket_number}}\nסיכום טיפול: {{resolution_summary}}\n\nצוות Workies', send_once: false },
  { key: 'user_ticket_closed', label: 'הקריאה נסגרה', recipient_type: 'user', enabled: true, subject_template: 'קריאת השירות שלך נסגרה | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך נסגרה.\n\nמספר קריאה: {{ticket_number}}\nסיכום טיפול: {{resolution_summary}}\n\nתודה,\nצוות Workies', send_once: true },
  { key: 'user_service_feedback_request', label: 'בקשת דירוג חוויית שירות', recipient_type: 'user', enabled: true, subject_template: 'נשמח לדירוג חוויית השירות שלך | Workies', body_template: 'שלום {{created_by_name}},\n\nקריאת השירות שלך נסגרה.\nנשמח אם תדרג בקצרה את חוויית השירות שקיבלת.\n\nהדירוג הוא בטווח 1 עד 10:\n10 = מעל לציפיות\n5 = סביר\n1 = טעון שיפור\n\nלמילוי הסקר:\n{{feedback_link}}\n\nתודה,\nצוות Workies', send_once: true },
  { key: 'manager_low_service_rating', label: 'התראת דירוג שירות נמוך', recipient_type: 'managers', enabled: true, subject_template: 'דירוג שירות נמוך התקבל | Workies', body_template: 'התקבל דירוג שירות נמוך עבור קריאת שירות.\n\nמספר קריאה: {{ticket_number}}\nלקוח: {{customer_name}}\nדירוג: {{feedback_rating}}\nהערה: {{feedback_comment}}\n\nנדרש מעקב מנהל.', send_once: true },
  { key: 'user_google_review_request', label: 'בקשת דירוג Google', recipient_type: 'user', enabled: true, subject_template: 'נשמח לדירוג שלך ב־Google | Workies', body_template: 'שלום {{created_by_name}},\n\nלפני מספר ימים סגרנו את קריאת השירות שלך.\nאם חוויית השירות הייתה טובה, נשמח לדירוג קצר ב־Google:\n\nhttps://g.page/r/CfHCiTs_vTSMEBM/review\n\nתודה,\nצוות Workies', reminder_minutes: 4320, send_once: true },
  { key: 'manager_sla_reminder', label: 'תזכורת לפני חריגת SLA', recipient_type: 'managers', enabled: true, subject_template: 'תזכורת SLA לפני חריגה | Workies', body_template: 'קריאת שירות מתקרבת לחריגת SLA.\n\nמספר קריאה: {{ticket_number}}\nלקוח: {{customer_name}}\nמיקום: {{room_label}}\nסוג קריאה: {{ticket_type}}\nמועד יעד: {{sla_deadline}}\n\nנדרש טיפול מיידי.', send_once: true },
  { key: 'manager_sla_breached', label: 'חריגת SLA', recipient_type: 'managers', enabled: true, subject_template: 'חריגת SLA בקריאת שירות | Workies', body_template: 'קריאת שירות חרגה מזמן ה־SLA.\n\nמספר קריאה: {{ticket_number}}\nלקוח: {{customer_name}}\nמיקום: {{room_label}}\nסוג קריאה: {{ticket_type}}\nסטטוס: {{status}}\n\nנדרש טיפול מנהל.', send_once: true },
];

async function ensureDefaultNotificationSettings(base44) {
  for (const item of DEFAULT_NOTIFICATION_SETTINGS) {
    const existing = await base44.asServiceRole.entities.NotificationSetting.filter({ key: item.key });
    if (!existing || existing.length === 0) {
      await base44.asServiceRole.entities.NotificationSetting.create(item);
    }
  }
}

// ─── Default survey template ──────────────────────────────────────
async function ensureDefaultSurveyTemplate(base44) {
  const existing = await base44.asServiceRole.entities.SurveyTemplate.filter({ key: 'service_ticket_feedback' });
  if (!existing || existing.length === 0) {
    await base44.asServiceRole.entities.SurveyTemplate.create({
      key: 'service_ticket_feedback',
      name: 'סקר חוויית שירות לאחר טיפול בקריאה',
      description: 'סקר קצר לדירוג חוויית השירות לאחר סגירת קריאת שירות',
      is_active: true,
      trigger_event: 'ticket_closed',
      questions: [
        { question_id: 'service_rating', label: 'איך היית מדרג את חוויית השירות שקיבלת?', type: 'rating_1_10', required: true, order: 1, help_text: '10 = מעל לציפיות, 5 = סביר, 1 = טעון שיפור' },
        { question_id: 'service_comment', label: 'נשמח לשמוע בקצרה מה עבד טוב או מה כדאי לשפר', type: 'text', required: false, order: 2, help_text: 'שדה זה אינו חובה' },
      ],
    });
  }
}

// ─── Printing package email builders ──────────────────────────────

function buildPrintingManagerCreatedEmail(ticket) {
  const billingLabel = ticket.printing_billing_method === 'monthly_account'
    ? 'הוספה לחשבון השכירות החודשי'
    : 'תשלום ידני מול הלקוח';
  const roomDisplay = e(ticket.room_label || ticket.room_number || 'לא משויך לחדר');
  const openedAt = ticket.opened_at ? new Date(ticket.opened_at).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' }) : '';

  const subject = `דחוף: בקשת עדכון חבילת הדפסה — SLA 5 דקות`;
  const body = `<h2>דחוף: בקשת עדכון חבילת הדפסה</h2>
<p>נפתחה בקשה חדשה לעדכון חבילת הדפסה.<br/>יש לטפל בבקשה בתוך 5 דקות.</p>
<h3>פרטי לקוח</h3>
<ul>
  <li><strong>שם לקוח:</strong> ${e(ticket.customer_name)}</li>
  <li><strong>מייל:</strong> ${e(ticket.email || ticket.creator_email)}</li>
  <li><strong>טלפון:</strong> ${e(ticket.phone)}</li>
  <li><strong>חדר:</strong> ${roomDisplay}</li>
</ul>
<h3>פרטי החבילה</h3>
<ul>
  <li><strong>חבילה:</strong> ${e(ticket.printing_package_name)}</li>
  <li><strong>קרדיטים:</strong> ${e(ticket.printing_package_credit_value)}</li>
  <li><strong>עלות:</strong> ₪${e(ticket.printing_package_payment_amount)} כולל מע״מ</li>
  <li><strong>אופן חיוב:</strong> ${billingLabel}</li>
</ul>
<h3>הנחיות פעולה</h3>
<ol>
  <li>להיכנס למערכת השירות.</li>
  <li>לפתוח / לעדכן את הקרדיטים ללקוח במערכת ההדפסות.</li>
  <li>לאחר טעינת הקרדיטים — לסגור את הקריאה כ"הושלם".</li>
  <li>המערכת תשלח מייל אוטומטי לגבייה לאחר סגירת הקריאה.</li>
</ol>
<p>
  <strong>מספר קריאה:</strong> ${e(ticket.ticket_number)}<br/>
  <strong>SLA:</strong> 5 דקות<br/>
  <strong>מועד פתיחה:</strong> ${openedAt}
</p>`;
  return { subject, body };
}

function buildPrintingCustomerCreatedEmail(ticket) {
  const roomDisplay = e(ticket.room_label || ticket.room_number || 'לא משויך לחדר');
  const subject = `בקשתך לעדכון חבילת הדפסה התקבלה`;
  const body = `<h2>בקשתך לעדכון חבילת הדפסה התקבלה</h2>
<p>שלום ${e(ticket.customer_name)},</p>
<p>בקשתך נמצאת בטיפול בשירות.<br/>בדקות הקרובות יתווספו הקרדיטים לחשבונך.</p>
<h3>פרטי הבקשה</h3>
<ul>
  <li><strong>חבילה:</strong> ${e(ticket.printing_package_name)}</li>
  <li><strong>עלות לתשלום:</strong> ₪${e(ticket.printing_package_payment_amount)} כולל מע״ב</li>
  <li><strong>קרדיטים:</strong> ${e(ticket.printing_package_credit_value)}</li>
  <li><strong>חדר:</strong> ${roomDisplay}</li>
  <li><strong>מספר קריאה:</strong> ${e(ticket.ticket_number)}</li>
</ul>
<p>צוות Workies</p>`;
  return { subject, body };
}

function buildPrintingCustomerCompletedEmail(ticket) {
  const subject = `חבילת ההדפסה עודכנה בהצלחה`;
  const body = `<h2>חבילת ההדפסה עודכנה בהצלחה</h2>
<p>שלום ${e(ticket.customer_name)},</p>
<p>הקרדיטים שביקשת נוספו לחשבונך.<br/>ניתן להתחיל להשתמש בחבילת ההדפסה.</p>
<ul>
  <li><strong>חבילה:</strong> ${e(ticket.printing_package_name)}</li>
  <li><strong>קרדיטים:</strong> ${e(ticket.printing_package_credit_value)}</li>
  <li><strong>מספר קריאה:</strong> ${e(ticket.ticket_number)}</li>
</ul>
<p>צוות Workies</p>`;
  return { subject, body };
}

function buildPrintingCollectionsEmail(ticket) {
  const billingLabel = ticket.printing_billing_method === 'monthly_account'
    ? 'הוספה לחשבון השכירות החודשי'
    : 'תשלום ידני מול הלקוח';
  const roomDisplay = e(ticket.room_label || ticket.room_number || 'לא משויך לחדר');
  const closedAt = ticket.closed_at ? new Date(ticket.closed_at).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' }) : '';

  const subject = `נדרש חיוב לקוח — חבילת הדפסה עודכנה`;
  const body = `<h2>נדרש חיוב לקוח עבור חבילת הדפסה</h2>
<p>חבילת הדפסה עודכנה ללקוח במערכת השירות.<br/>יש לוודא פתיחת חיוב / גבייה בהתאם.</p>
<h3>פרטי לקוח</h3>
<ul>
  <li><strong>שם לקוח:</strong> ${e(ticket.customer_name)}</li>
  <li><strong>מייל:</strong> ${e(ticket.email || ticket.creator_email)}</li>
  <li><strong>טלפון:</strong> ${e(ticket.phone)}</li>
  <li><strong>חדר:</strong> ${roomDisplay}</li>
</ul>
<h3>פרטי חיוב</h3>
<ul>
  <li><strong>חבילה:</strong> ${e(ticket.printing_package_name)}</li>
  <li><strong>קרדיטים:</strong> ${e(ticket.printing_package_credit_value)}</li>
  <li><strong>עלות לתשלום:</strong> ₪${e(ticket.printing_package_payment_amount)} כולל מע״ב</li>
  <li><strong>אופן חיוב:</strong> ${billingLabel}</li>
</ul>
<p>
  <strong>מספר קריאה:</strong> ${e(ticket.ticket_number)}<br/>
  <strong>מועד סגירה:</strong> ${closedAt}
</p>`;
  return { subject, body };
}

function buildPrintingFollowupEmail(ticket) {
  const roomDisplay = e(ticket.room_label || ticket.room_number || 'לא משויך לחדר');
  const subject = `תזכורת: לוודא פתיחת גבייה עבור חבילת הדפסה`;
  const body = `<h2>תזכורת שירות — בדיקת גבייה</h2>
<p>אתמול נסגרה קריאה לעדכון חבילת הדפסה.<br/>יש לוודא שהקריאה נפתחה / טופלה מול הגבייה.</p>
<ul>
  <li><strong>לקוח:</strong> ${e(ticket.customer_name)}</li>
  <li><strong>חדר:</strong> ${roomDisplay}</li>
  <li><strong>חבילה:</strong> ${e(ticket.printing_package_name)}</li>
  <li><strong>עלות:</strong> ₪${e(ticket.printing_package_payment_amount)} כולל מע״ב</li>
  <li><strong>מספר קריאה:</strong> ${e(ticket.ticket_number)}</li>
</ul>`;
  return { subject, body };
}

// ─── Main handler ─────────────────────────────────────────────────
Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const now = new Date();

  const reqBody = await req.json();
  const { action, newStatus, rating, comment } = reqBody;
  let ticket = reqBody.ticket;

  if (!action) {
    return Response.json({ error: 'missing action' }, { status: 400 });
  }

  const ACTIONS_WITHOUT_TICKET = ['check_sla', 'check_post_closure', 'ensure_defaults'];
  if (!ticket && !ACTIONS_WITHOUT_TICKET.includes(action)) {
    return Response.json({ error: 'missing ticket' }, { status: 400 });
  }

  // Security: ticket-bearing actions require an authenticated caller, and the
  // ticket data is never trusted from the request body — the server-side record
  // is loaded by id and overrides any client-supplied fields (including
  // feedback_token), so no service-role write can be driven by forged data.
  let user = null;
  try { user = await base44.auth.me(); } catch (_e) { user = null; }
  const isManager = !!user && !reqBody.device_token && (user.role === 'admin' || user.role === 'manager');

  // Scheduled actions run from workflows as staff; nobody else may trigger the alert pipeline.
  if (ACTIONS_WITHOUT_TICKET.includes(action) && !ticket) {
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isManager) return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  // A customer without an account: only the 'opened' notice of their own company's ticket.
  const device = await getDevice(base44.asServiceRole, reqBody.device_token);
  if (device && action !== 'ticket_created') return Response.json({ error: 'Forbidden' }, { status: 403 });

  if (ticket) {
    if (!user && !device) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!ticket.id) {
      return Response.json({ error: 'missing ticket id' }, { status: 400 });
    }
    let serverTicket = null;
    try {
      const serverTickets = await base44.asServiceRole.entities.ServiceTicket.filter({ id: ticket.id });
      serverTicket = serverTickets[0] || null;
    } catch (_e) {
      serverTicket = null;
    }
    if (!serverTicket) {
      return Response.json({ error: 'ticket not found' }, { status: 404 });
    }
    const own = device ? serverTicket.customer_key === device.customer_key : serverTicket.created_by_id === user?.id;
    if (!isManager && !own) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    // Sent once per ticket, so repeating the request never sends the emails again.
    if (device && (await base44.asServiceRole.entities.NotificationLog.filter({ ticket_id: serverTicket.id })).length) {
      return Response.json({ ok: true, action, already: true });
    }
    ticket = { ...ticket, ...serverTicket, creator_email: await creatorEmail(base44, serverTicket) };
  }

  // Ensure defaults on every call
  await ensureDefaultNotificationSettings(base44);
  await ensureDefaultSurveyTemplate(base44);

  const results = {};

  // ── ensure_defaults ───────────────────────────────────────────
  if (action === 'ensure_defaults') {
    return Response.json({ ok: true, action, ensured: true });
  }

  // ── ticket_created ────────────────────────────────────────────
  if (action === 'ticket_created') {
    // 0. Printing package request — specialized emails
    if (ticket.is_printing_package_request === true || ticket.request_type === 'printing_package_update') {
      // Manager email with action instructions
      const managers = await getPrintingRecipients(base44);
      const { subject: ppSubject, body: ppBody } = buildPrintingManagerCreatedEmail(ticket);

      let mgrSent = false;
      for (const mgr of managers) {
        if (!mgr.email) continue;
        const sent = await sendAndLog(base44, {
          key: 'printing_manager_created',
          toEmail: mgr.email,
          subject: ppSubject,
          bodyHtml: buildHtml(ppBody),
          ticket,
          recipientType: 'managers',
        });
        if (sent) mgrSent = true;
      }
      results.printing_manager_created = mgrSent;

      // Customer confirmation email
      const customerEmail = ticket.email || ticket.creator_email || '';
      if (customerEmail) {
        const { subject: custSubject, body: custBody } = buildPrintingCustomerCreatedEmail(ticket);
        const custSent = await sendAndLog(base44, {
          key: 'printing_customer_created',
          toEmail: customerEmail,
          subject: custSubject,
          bodyHtml: buildHtml(custBody),
          ticket,
          recipientType: 'user',
        });
        results.printing_customer_created = custSent;
      } else {
        results.printing_customer_created = false;
      }

      // Update ticket flags
      await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, {
        printing_manager_created_email_sent: mgrSent,
        printing_customer_created_email_sent: !!results.printing_customer_created,
        manager_alert_sent: mgrSent,
      });

      return Response.json({ ok: true, action, results });
    }

    // 1. User email
    const userSetting = await getSetting(base44, 'user_ticket_created');
    if (userSetting?.enabled && ticket.creator_email) {
      const subject = renderTemplate(userSetting.subject_template, ticket, false);
      const body = renderTemplate(userSetting.body_template, ticket);
      const sent = await sendAndLog(base44, { key: 'user_ticket_created', toEmail: ticket.creator_email, subject, bodyHtml: buildHtml(body), ticket, recipientType: 'user' });
      if (sent) await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, { user_created_email_sent: true });
      results.user_created = sent;
    } else {
      await logSkipped(base44, { key: 'user_ticket_created', ticket, reason: userSetting ? 'disabled or no email' : 'NotificationSetting missing', recipientType: 'user' });
      results.user_created = false;
    }

    // 2. Manager notification — every ticket
    const managerSetting = await getSetting(base44, 'manager_ticket_created');
    if (managerSetting?.enabled) {
      const allUsers = await base44.asServiceRole.entities.User.list();
      const managers = alertRecipients(allUsers, SERVICE);
      let managerSent = false;
      for (const mgr of managers) {
        if (!mgr.email) continue;
        const subject = renderTemplate(managerSetting.subject_template, ticket, false);
        const body = renderTemplate(managerSetting.body_template, ticket);
        const sent = await sendAndLog(base44, { key: 'manager_ticket_created', toEmail: mgr.email, subject, bodyHtml: buildHtml(body), ticket, recipientType: 'managers' });
        if (sent) managerSent = true;
      }
      results.manager_ticket_created = managerSent;
    } else {
      await logSkipped(base44, { key: 'manager_ticket_created', ticket, reason: managerSetting ? 'disabled' : 'NotificationSetting missing', recipientType: 'managers' });
    }

    // 3. Urgent alert for high/critical
    if (['גבוהה', 'קריטית'].includes(ticket.priority)) {
      const urgentSetting = await getSetting(base44, 'manager_urgent_ticket_created');
      if (urgentSetting?.enabled) {
        const allUsers = await base44.asServiceRole.entities.User.list();
        const managers = alertRecipients(allUsers, SERVICE);
        let urgentSent = false;
        for (const mgr of managers) {
          if (!mgr.email) continue;
          const subject = renderTemplate(urgentSetting.subject_template, ticket, false);
          const body = renderTemplate(urgentSetting.body_template, ticket);
          const sent = await sendAndLog(base44, { key: 'manager_urgent_ticket_created', toEmail: mgr.email, subject, bodyHtml: buildHtml(body), ticket, recipientType: 'managers' });
          if (sent) urgentSent = true;
        }
        if (urgentSent) await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, { manager_alert_sent: true });
        results.managers_urgent = urgentSent;
      }
    }
  }

  // ── status_changed ────────────────────────────────────────────
  if (action === 'status_changed') {
    const isPrintingClosed = ticket.is_printing_package_request === true &&
      (newStatus === 'הושלם' || newStatus === 'נסגרה');

    // Printing package closed — specialized emails
    if (isPrintingClosed && !ticket.printing_customer_completed_email_sent) {
      const nowIso = new Date().toISOString();
      const followupDueAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

      // 1. Customer completion email
      const customerEmail = ticket.email || ticket.creator_email || '';
      if (customerEmail) {
        const { subject, body } = buildPrintingCustomerCompletedEmail(ticket);
        await sendAndLog(base44, {
          key: 'printing_customer_completed',
          toEmail: customerEmail,
          subject,
          bodyHtml: buildHtml(body),
          ticket,
          recipientType: 'user',
        });
      }

      // 2. Collections email
      const collectionsRecipients = await getCollectionsRecipients(base44);
      const { subject: colSubject, body: colBody } = buildPrintingCollectionsEmail(ticket);
      let colSent = false;
      for (const rcpt of collectionsRecipients) {
        if (!rcpt.email) continue;
        const sent = await sendAndLog(base44, {
          key: 'printing_collections',
          toEmail: rcpt.email,
          subject: colSubject,
          bodyHtml: buildHtml(colBody),
          ticket,
          recipientType: 'managers',
        });
        if (sent) colSent = true;
      }

      // 3. Update ticket flags + schedule followup
      await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, {
        printing_customer_completed_email_sent: true,
        printing_collections_email_sent: colSent,
        printing_collections_email_sent_at: colSent ? nowIso : null,
        printing_collections_followup_due_at: followupDueAt,
        printing_collections_followup_sent: false,
      });

      results.printing_closed = true;
      results.printing_collections_sent = colSent;
      return Response.json({ ok: true, action, results });
    }

    // Skip generic status emails for printing tickets
    if (isPrintingClosed) {
      return Response.json({ ok: true, action, results });
    }

    if (!ticket.creator_email) {
      return Response.json({ ok: true, action, results });
    }

    const keyMap = {
      'שויכה לטיפול': 'user_ticket_assigned',
      'בטיפול': 'user_ticket_status_in_progress',
      'ממתינה': 'user_ticket_waiting',
      'טופלה': 'user_ticket_resolved',
      'נסגרה': 'user_ticket_closed',
      'הושלם': 'user_ticket_closed',
    };
    const key = keyMap[newStatus];
    if (key) {
      const setting = await getSetting(base44, key);
      if (setting?.enabled) {
        const subject = renderTemplate(setting.subject_template, ticket, false);
        const body = renderTemplate(setting.body_template, ticket);
        const sent = await sendAndLog(base44, { key, toEmail: ticket.creator_email, subject, bodyHtml: buildHtml(body), ticket, recipientType: 'user' });
        if (sent) await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, { user_status_email_sent_at: new Date().toISOString() });
        results.user_status_email = sent;
      } else {
        await logSkipped(base44, { key, ticket, reason: setting ? 'disabled' : 'NotificationSetting missing', recipientType: 'user' });
      }
    }
  }

  // ── printing_package_completed ──────────────────────────────────
  if (action === 'printing_package_completed') {
    const COMPLETION_STATUSES = ['הושלם', 'טופלה', 'נסגרה'];

    if (ticket.is_printing_package_request !== true) {
      return Response.json({ ok: true, action, skipped: true, reason: 'not_printing_package' });
    }
    if (!COMPLETION_STATUSES.includes(ticket.status)) {
      return Response.json({ ok: true, action, skipped: true, reason: 'status_not_completion' });
    }
    if (ticket.printing_collections_email_sent === true) {
      return Response.json({ ok: true, action, skipped: true, reason: 'collections_email_already_sent' });
    }

    const nowIso = new Date().toISOString();
    const followupDueAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    // 1. Customer completion email (if not already sent)
    if (!ticket.printing_customer_completed_email_sent) {
      const customerEmail = ticket.email || ticket.creator_email || '';
      if (customerEmail) {
        const { subject, body } = buildPrintingCustomerCompletedEmail(ticket);
        await sendAndLog(base44, {
          key: 'printing_customer_completed',
          toEmail: customerEmail,
          subject,
          bodyHtml: buildHtml(body),
          ticket,
          recipientType: 'user',
        });
      }
    }

    // 2. Collections email
    const collectionsRecipients = await getCollectionsRecipients(base44);
    const { subject: colSubject, body: colBody } = buildPrintingCollectionsEmail(ticket);
    let colSent = false;
    for (const rcpt of collectionsRecipients) {
      if (!rcpt.email) continue;
      const sent = await sendAndLog(base44, {
        key: 'printing_collections',
        toEmail: rcpt.email,
        subject: colSubject,
        bodyHtml: buildHtml(colBody),
        ticket,
        recipientType: 'managers',
      });
      if (sent) colSent = true;
    }

    // 3. Update ticket flags + schedule followup
    await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, {
      printing_customer_completed_email_sent: true,
      printing_collections_email_sent: colSent,
      printing_collections_email_sent_at: colSent ? nowIso : null,
      printing_collections_followup_due_at: followupDueAt,
      printing_collections_followup_sent: false,
    });

    results.printing_collections_sent = colSent;
    return Response.json({ ok: true, action, results });
  }

  // ── feedback_request ──────────────────────────────────────────
  if (action === 'feedback_request') {
    const setting = await getSetting(base44, 'user_service_feedback_request');
    // Prefer customer_email (from synced tenant data), fall back to the creator looked up by created_by_id
    const recipientEmail = ticket.customer_email || ticket.email || ticket.creator_email || '';
    if (!setting?.enabled) {
      await logSkipped(base44, { key: 'user_service_feedback_request', ticket, reason: setting ? 'disabled' : 'NotificationSetting missing', recipientType: 'user' });
      results.feedback_request = false;
    } else if (!recipientEmail) {
      await logSkipped(base44, { key: 'user_service_feedback_request', ticket, reason: 'no recipient email (customer email or ticket creator)', recipientType: 'user' });
      results.feedback_request = false;
    } else {
      const ticketWithFeedback = await ensureFeedbackFields(base44, ticket, req);
      if (!ticketWithFeedback.feedback_link) {
        await logSkipped(base44, { key: 'user_service_feedback_request', ticket, reason: 'feedback_link could not be generated', recipientType: 'user' });
        results.feedback_request = false;
      } else {
        const subject = renderTemplate(setting.subject_template, ticketWithFeedback, false);
        const body = renderTemplate(setting.body_template, ticketWithFeedback);
        const sent = await sendAndLog(base44, { key: 'user_service_feedback_request', toEmail: recipientEmail, subject, bodyHtml: buildHtml(body), ticket: ticketWithFeedback, recipientType: 'user' });
        if (sent) await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, { feedback_request_sent: true, feedback_request_sent_at: new Date().toISOString() });
        results.feedback_request = sent;
      }
    }
  }

  // ── low_rating_alert ──────────────────────────────────────────
  if (action === 'low_rating_alert') {
    const setting = await getSetting(base44, 'manager_low_service_rating');
    if (!setting?.enabled) {
      await logSkipped(base44, { key: 'manager_low_service_rating', ticket, reason: setting ? 'disabled' : 'NotificationSetting missing or disabled', recipientType: 'managers' });
      results.low_rating_alert = false;
    } else {
      const allUsers = await base44.asServiceRole.entities.User.list();
      const managers = alertRecipients(allUsers, SERVICE);
      let sentAny = false;
      const ticketForEmail = { ...ticket, feedback_rating: rating || ticket.feedback_rating, feedback_comment: comment || ticket.feedback_comment };
      for (const mgr of managers) {
        if (!mgr.email) continue;
        const subject = renderTemplate(setting.subject_template, ticketForEmail, false);
        const body = renderTemplate(setting.body_template, ticketForEmail);
        const sent = await sendAndLog(base44, { key: 'manager_low_service_rating', toEmail: mgr.email, subject, bodyHtml: buildHtml(body), ticket: ticketForEmail, recipientType: 'managers' });
        if (sent) sentAny = true;
      }
      results.low_rating_alert = sentAny;
    }
  }

  // ── google_review_request ─────────────────────────────────────
  if (action === 'google_review_request') {
    const setting = await getSetting(base44, 'user_google_review_request');
    if (setting?.enabled && ticket.creator_email) {
      const subject = renderTemplate(setting.subject_template, ticket, false);
      const body = renderTemplate(setting.body_template, ticket);
      const sent = await sendAndLog(base44, { key: 'user_google_review_request', toEmail: ticket.creator_email, subject, bodyHtml: buildHtml(body), ticket, recipientType: 'user' });
      if (sent) await base44.asServiceRole.entities.ServiceTicket.update(ticket.id, { google_review_request_sent: true, google_review_request_sent_at: new Date().toISOString() });
      results.google_review = sent;
    } else {
      await logSkipped(base44, { key: 'user_google_review_request', ticket, reason: setting ? 'disabled or no email' : 'NotificationSetting missing', recipientType: 'user' });
      results.google_review = false;
    }
  }

  // ── deadline_updated ──────────────────────────────────────────
  if (action === 'deadline_updated') {
    const customerEmail = ticket.email || ticket.creator_email || '';
    const deadlineStr = ticket.treatment_deadline
      ? new Date(ticket.treatment_deadline).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' })
      : '';
    const subject = `עדכון תאריך יעד לקריאת השירות שלך | Workies`;
    const body = `שלום ${e(ticket.created_by_name || ticket.customer_name)},\n\nעדכנו את תאריך היעד הצפוי לסיום טיפול בקריאת השירות שלך.\n\nמספר קריאה: ${e(ticket.ticket_number)}\nתאריך יעד חדש: ${deadlineStr}\n\nצוות Workies`;

    if (customerEmail) {
      const sent = await sendAndLog(base44, {
        key: 'user_deadline_updated',
        toEmail: customerEmail,
        subject,
        bodyHtml: buildHtml(body),
        ticket,
        recipientType: 'user',
      });
      results.deadline_updated = sent;
    } else {
      await logSkipped(base44, { key: 'user_deadline_updated', ticket, reason: 'no customer email', recipientType: 'user' });
      results.deadline_updated = false;
    }
  }

  // ── check_post_closure ────────────────────────────────────────
  if (action === 'check_post_closure') {
    const closedTickets = await base44.asServiceRole.entities.ServiceTicket.filter({ status: 'נסגרה' });
    const completedTickets = await base44.asServiceRole.entities.ServiceTicket.filter({ status: 'הושלם' });
    const allClosedTickets = [...closedTickets, ...completedTickets];
    const nowMs = now.getTime();
    const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;
    let googleSent = 0;
    for (const t of allClosedTickets) {
      if (!t.closed_at || t.google_review_request_sent || (!t.created_by_id && !t.contact_email)) continue;
      if (t.requires_manager_followup || t.google_review_blocked_reason) continue;
      const closedMs = new Date(t.closed_at).getTime();
      if (nowMs - closedMs < THREE_DAYS) continue;
      const setting = await getSetting(base44, 'user_google_review_request');
      if (!setting?.enabled) continue;
      const subject = renderTemplate(setting.subject_template, t, false);
      const body = renderTemplate(setting.body_template, t);
      const toEmail = await creatorEmail(base44, t);
      if (!toEmail) continue;
      const sent = await sendAndLog(base44, { key: 'user_google_review_request', toEmail, subject, bodyHtml: buildHtml(body), ticket: t, recipientType: 'user' });
      if (sent) {
        await base44.asServiceRole.entities.ServiceTicket.update(t.id, { google_review_request_sent: true, google_review_request_sent_at: new Date().toISOString() });
        googleSent++;
      }
    }
    results.google_reviews_sent = googleSent;

    // ── Printing followup reminders ──
    const printingTickets = await base44.asServiceRole.entities.ServiceTicket.filter({ is_printing_package_request: true });
    let followupSent = 0;
    const followupRecipients = await getServiceFollowupRecipients(base44);

    for (const t of printingTickets) {
      if (!t.printing_collections_followup_due_at || t.printing_collections_followup_sent) continue;
      const dueMs = new Date(t.printing_collections_followup_due_at).getTime();
      if (nowMs < dueMs) continue;

      const { subject, body } = buildPrintingFollowupEmail(t);
      let sent = false;
      for (const rcpt of followupRecipients) {
        if (!rcpt.email) continue;
        const ok = await sendAndLog(base44, {
          key: 'printing_collections_followup',
          toEmail: rcpt.email,
          subject,
          bodyHtml: buildHtml(body),
          ticket: t,
          recipientType: 'managers',
        });
        if (ok) sent = true;
      }
      if (sent) {
        await base44.asServiceRole.entities.ServiceTicket.update(t.id, { printing_collections_followup_sent: true });
        followupSent++;
      }
    }
    results.printing_followups_sent = followupSent;
  }

  // ── check_sla ─────────────────────────────────────────────────
  if (action === 'check_sla') {
    const openTickets = await base44.asServiceRole.entities.ServiceTicket.filter({ status: { $nin: ['נסגרה', 'הושלם', 'בוטל'] } });
    let reminders = 0, breaches = 0;
    const allUsers = await base44.asServiceRole.entities.User.list();
    const managers = alertRecipients(allUsers, SERVICE);
    const nowMs = now.getTime();

    for (const t of openTickets) {
      // Skip closed-ish statuses
      if (t.status === 'הושלם' || t.status === 'בוטל') continue;

      const warningAtMs = t.sla_warning_at_ms ? Number(t.sla_warning_at_ms) : (t.sla_warning_at ? new Date(t.sla_warning_at).getTime() : null);
      const deadlineMs = t.sla_deadline_ms ? Number(t.sla_deadline_ms) : (t.sla_deadline ? new Date(t.sla_deadline).getTime() : null);

      if (warningAtMs && !t.sla_reminder_sent && warningAtMs <= nowMs) {
        const setting = await getSetting(base44, 'manager_sla_reminder');
        if (setting?.enabled) {
          let sent = false;
          for (const mgr of managers) {
            if (!mgr.email) continue;
            const subject = renderTemplate(setting.subject_template, t, false);
            const body = renderTemplate(setting.body_template, t);
            const ok = await sendAndLog(base44, { key: 'manager_sla_reminder', toEmail: mgr.email, subject, bodyHtml: buildHtml(body), ticket: t, recipientType: 'managers' });
            if (ok) sent = true;
          }
          if (sent) { await base44.asServiceRole.entities.ServiceTicket.update(t.id, { sla_reminder_sent: true }); reminders++; }
        }
      }

      if (deadlineMs && !t.sla_breach_alert_sent && deadlineMs < nowMs) {
        const setting = await getSetting(base44, 'manager_sla_breached');
        if (setting?.enabled) {
          let sent = false;
          for (const mgr of managers) {
            if (!mgr.email) continue;
            const subject = renderTemplate(setting.subject_template, t, false);
            const body = renderTemplate(setting.body_template, t);
            const ok = await sendAndLog(base44, { key: 'manager_sla_breached', toEmail: mgr.email, subject, bodyHtml: buildHtml(body), ticket: t, recipientType: 'managers' });
            if (ok) sent = true;
          }
          if (sent) { await base44.asServiceRole.entities.ServiceTicket.update(t.id, { sla_breach_alert_sent: true, sla_breached: true }); breaches++; }
        }
      }
    }
    results.reminders_sent = reminders;
    results.breaches_sent = breaches;

    // ── Operations manager alerts: 15 min before SLA deadline + high priority ──
    const opsEmails = [...new Set(alertRecipients(allUsers, OPERATIONS).map(u => u.email))];
    const alreadySent = async (ticketId, key) =>
      (await base44.asServiceRole.entities.NotificationLog.filter({ ticket_id: ticketId, notification_key: key, status: 'sent' })).length > 0;
    const sendOps = async (t, key, subject, body) => {
      let ok = false;
      for (const to of opsEmails) {
        if (await sendAndLog(base44, { key, toEmail: to, subject, bodyHtml: buildHtml(body), ticket: t, recipientType: 'managers' })) ok = true;
      }
      return ok;
    };
    const details = (t) => `מספר קריאה: ${e(t.ticket_number)}\nלקוח: ${e(t.customer_name)}\nמיקום: ${e(t.room_label || t.room_number || t.area)}\nסוג קריאה: ${e(t.ticket_type)}\nדחיפות: ${e(t.priority)}\nסטטוס: ${e(t.status)}\n\n${APP_BASE_URL}/tickets/${e(t.id)}`;
    let opsSla = 0, opsUrgent = 0;
    for (const t of openTickets) {
      if (['הושלם', 'בוטל', 'נסגרה', 'טופלה'].includes(t.status) || t.sla_excluded || t.no_sla) continue;
      const deadlineMs = t.sla_deadline_ms ? Number(t.sla_deadline_ms) : (t.sla_deadline ? new Date(t.sla_deadline).getTime() : null);
      if (deadlineMs && deadlineMs > nowMs && deadlineMs - nowMs <= 15 * 60 * 1000 && !(await alreadySent(t.id, 'ops_sla_15min'))) {
        const when = new Date(deadlineMs).toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit' });
        if (await sendOps(t, 'ops_sla_15min', `התראה: קריאה ${t.ticket_number} תחרוג מ-SLA בעוד פחות מ-15 דקות`, `קריאת שירות עומדת לחרוג מזמן ה-SLA בשעה ${when}.\n\n${details(t)}`)) opsSla++;
      }
      if (['גבוהה', 'קריטית'].includes(t.priority) && !(await alreadySent(t.id, 'ops_high_priority'))) {
        if (await sendOps(t, 'ops_high_priority', `קריאה בדחיפות ${t.priority}: ${t.ticket_number}`, `קריאת שירות בדחיפות ${e(t.priority)} ממתינה לטיפול.\n\n${details(t)}`)) opsUrgent++;
      }
    }
    results.ops_sla_alerts = opsSla;
    results.ops_urgent_alerts = opsUrgent;
  }

  return Response.json({ ok: true, action, results });
});