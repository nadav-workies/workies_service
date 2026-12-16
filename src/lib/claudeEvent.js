const IMG = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/";
const VID = "https://media.base44.com/videos/public/6a1d5a36316988d9f113f88e/";

export const CAMPAIGN = "claude_marketing";
export const PAGE_URL = "https://service.workies.co.il/claude-marketing";
export const CLAUDE_DOWNLOAD = "https://claude.com/download";

export const MEDIA = {
  claude: IMG + "1317852b7c1cc761a18bada16bdc7d61_cmk-claude.svg",
  logo: IMG + "0a5b9ae629404100a9901616c6c3159a_cmk-logo.png",
  hero: IMG + "38c9a507d4792506cf7f68fd81c019b5_cmk-room.webp",
  heroMobile: IMG + "fdf68b76c5ff6f44b45c1c78b1aa077e_cmk-room-m.webp",
  nadav: IMG + "eb6b24b7feb103ebddc1aab6e79ff6da_cmk-nadav.jpg",
  lecture: IMG + "adae322f40bec243cdc7985e83c57808_cmk-lec.jpg",
  place1: IMG + "ffc62cbac6ad95dc7e676e14b4a9149e_cmk-p1.webp",
  place2: IMG + "b4381ca0ebfca36640963b014c01c2e6_cmk-p2.webp",
  place3: IMG + "766acfa0a4ed83a081b15ed6ba51fe70_cmk-p3.webp",
  film: VID + "4ebaa42f39c4f3902b472aaea32d0cf6_cmk-hero.mp4",
  filmPoster: IMG + "f1812de118699c0587e5a8175f68436b_cmk-hero.jpg",
  carousel: VID + "644104c2fe0a99d4c8bc944d400e4bec_cmk-carousel.mp4",
  carouselPoster: IMG + "53ce6c37f3699b4315cad2cb1bcc427c_cmk-carousel.jpg",
  theme: VID + "4fe1a3718c5f8d735834efea376be6bd_cmk-theme.mp4",
  themePoster: IMG + "25c60b790e7a3efef72d8690b80da4cb_cmk-theme.jpg",
  reel: VID + "7405ee38422cbb3447c7a918096e1fd6_cmk-reel.mp4",
  reelPoster: IMG + "1c86d079b8bdacf2f5ba6a12470840eb_cmk-reel.jpg",
};

// The same session on two dates. The server opens the second one when the first is full and enough people wait.
export const SLOTS = [
  { slot: 0, date: "2026-12-23", day: "רביעי", short: "23.12", start: "17:00", end: "18:30" },
  { slot: 1, date: "2026-12-28", day: "שני", short: "28.12", start: "17:00", end: "18:30" },
];
export const WHATSAPP_URL = `https://wa.me/972542245610?text=${encodeURIComponent("היי נדב, יש לי שאלה על סדנת שיווק עם Claude")}`;

// Event details for the calendar; spread a slot over it for the second date.
export const EVENT = {
  name: "שיווק עם Claude | המפגש הראשון",
  ...SLOTS[0],
  location: "Workies, דרך אליהו נאוי 24, באר שבע",
  url: PAGE_URL,
};

// Private code of the registrant, kept only for this browser visit.
const KEY = "claude_marketing_token";
export const saveToken = t => { try { sessionStorage.setItem(KEY, t || ""); } catch { /* private mode */ } };
export const saveWaitlist = on => { try { sessionStorage.setItem("claude_marketing_waitlist", on ? "1" : ""); } catch { /* private mode */ } };
export const isWaitlisted = () => { try { return sessionStorage.getItem("claude_marketing_waitlist") === "1"; } catch { return false; } };
export const saveSlot = slot => { try { sessionStorage.setItem("claude_marketing_slot", slot ? "1" : ""); } catch { /* private mode */ } };
export const loadSlot = () => { try { return sessionStorage.getItem("claude_marketing_slot") ? 1 : 0; } catch { return 0; } };
export const loadToken = () => { try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } };

// Marks that the registrant pressed "save to calendar". Never blocks the click.
export function markCalendar(campaign, token) {
  if (token) fetch("/functions/eventRsvp", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "calendar", campaign, token }) }).catch(() => {});
}
