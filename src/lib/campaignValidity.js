import { base44 } from "@/api/base44Client";

export function dateIsActive(endDate, now = new Date()) {
  return !endDate || new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(now) <= endDate;
}
export function campaignActive(validity) {
  return !!validity && validity.is_enabled !== false && dateIsActive(validity.end_date);
}
export async function getCampaignValidity(campaign) {
  const { items } = await base44.entities.CampaignValidity.filter({ campaign }, { sort: "-created_date", limit: 1 });
  if (!items[0] && campaign === "eventor") return { campaign, end_date: "", is_enabled: false };
  return items[0] || { campaign, end_date: { referral: "2026-10-15", hr_meetup: "2026-11-23", claude_marketing: "2026-12-22", claude_marketing_3: "2027-01-05" }[campaign] || "" };
}
export function formatEndDate(value) {
  return value ? value.split("-").reverse().join(".") : "ללא הגבלת תוקף";
}