// ─── קובץ הרשאות מרכזי ──────────────────────────────────────────
// כל בדיקות ההרשאה במערכת צריכות לעבור דרך פונקציות אלו.
// אין לפזר בדיקות role === 'admin' וכו׳ ברחבי המסכים.

export function isAdmin(user) {
  return user?.role === "admin";
}

export function isManager(user) {
  return user?.role === "manager";
}

export function isManagerOrAdmin(user) {
  return ["admin", "manager"].includes(user?.role);
}

// ── ניהול לידים — Admin + Manager + מנהל מכירות / תפעול / גבייה ──
const LEAD_INTERNAL_ROLES = ["sales_manager", "operations_manager", "collections_manager"];

export function canManageLeads(user) {
  return isManagerOrAdmin(user) || LEAD_INTERNAL_ROLES.includes(user?.internal_role);
}

// ── הזמנות הסעדה לאירועים — Admin + Manager + מנהל מכירות / תפעול / גבייה ──
// עריכת ספקים ותפריטים — Admin + Manager + מנהל מכירות

export function canManageCatering(user) {
  return canManageLeads(user);
}

export function canEditCateringCatalog(user) {
  return isManagerOrAdmin(user) || user?.internal_role === "sales_manager";
}

// ── מדריך למשתמש — סרטוני תפעול לצוות ולמנהלים ───────────────────

export function canSeeStaffGuides(user) {
  return isManagerOrAdmin(user) || ["service_manager", "sales_manager", "operations_manager", "collections_manager", "maintenance_manager"].includes(user?.internal_role);
}

// ── פעולות רגישות — Admin בלבד ──────────────────────────────────

export function canDeleteRecords(user) {
  return isAdmin(user);
}

export function canManageSystemSettings(user) {
  return isAdmin(user);
}

export function canManageSlaSettings(user) {
  return isAdmin(user);
}

export function canOverrideSlaException(user) {
  return isAdmin(user);
}

export function canManagePermissions(user) {
  return isAdmin(user);
}

// ── ניהול לקוחות — Admin + Manager ────────────────────────────────

export function canManageCustomers(user) {
  return isManagerOrAdmin(user);
}

export function canImportCustomers(user) {
  return isManagerOrAdmin(user);
}

export function canInviteCustomers(user) {
  return isManagerOrAdmin(user);
}

export function canAddTenantToRoom(user) {
  return isManagerOrAdmin(user);
}

// ── צפייה וטיפול בקריאות — Admin + Manager ───────────────────────

export function canViewManagerDashboard(user) {
  return isManagerOrAdmin(user);
}

export function canViewAllTickets(user) {
  return isManagerOrAdmin(user);
}

export function canEditTicket(user) {
  return isManagerOrAdmin(user);
}

export function canCloseTicket(user) {
  return isManagerOrAdmin(user);
}

// ── תוכנית תחזוקה — Admin + Manager + מנהל תפעול + מנהל תחזוקה ─────────

export function canManageMaintenancePlan(user) {
  return ["admin", "manager", "operations_manager", "maintenance_manager"].includes(user?.role);
}

// אישור תוכנית תחזוקה — אדמין או מנהל תפעול בלבד
export function canApproveMaintenancePlan(user) {
  return ["admin", "operations_manager"].includes(user?.role);
}