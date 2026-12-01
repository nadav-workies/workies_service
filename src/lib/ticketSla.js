import { calculateSlaWarningAtMs, PRIORITY_SLA_MINUTES } from "@/lib/slaUtils";
import { calculateSlaDeadlineWithinServiceHours } from "@/lib/slaAgent";

// The SLA fields every new service call gets, from the topic's time or the priority's default.
export function slaFields(openedAt, slaMinutes, priority) {
  const slaMin = Number(slaMinutes || PRIORITY_SLA_MINUTES[priority] || 0) || null;
  let start = null, deadline = null, warning = null;
  if (slaMin) {
    const { slaStart, slaDeadline } = calculateSlaDeadlineWithinServiceHours(openedAt, slaMin);
    start = slaStart.getTime();
    deadline = slaDeadline.getTime();
    warning = calculateSlaWarningAtMs(start, slaMin);
  }
  const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
  return {
    sla_minutes: slaMin,
    sla_start_at: iso(start), sla_start_at_ms: start,
    sla_deadline: iso(deadline), sla_deadline_ms: deadline,
    sla_warning_at: iso(warning), sla_warning_at_ms: warning,
    sla_breached: false, customer_response_sent: false, manager_alert_sent: false, sla_reminder_sent: false, sla_breach_alert_sent: false,
  };
}