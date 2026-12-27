import { CATALOG_URL, SPACES, imageUrl } from "@/lib/spacesCatalog";

const TITLE = "קטלוג החללים של וורקיז באר שבע";
const TEXT = "חדרי ישיבות, כיתות לימוד ואולם האיוונטור בבאר שבע: סרטון, תמונות, קיבולת ומפרט לכל חלל.";

// Head tags for link previews and search. Removed when leaving the page.
export function catalogHeadTags() {
  const before = document.title;
  document.title = TITLE;
  const els = [["name", "description", TEXT], ["property", "og:title", TITLE], ["property", "og:description", TEXT], ["property", "og:image", imageUrl(SPACES[0].photos[0])],
    ["property", "og:type", "website"], ["property", "og:url", CATALOG_URL], ["property", "og:locale", "he_IL"]].map(([attr, key, content]) => {
    const el = document.createElement("meta");
    el.setAttribute(attr, key); el.setAttribute("content", content);
    document.head.appendChild(el);
    return el;
  });
  return () => { document.title = before; els.forEach((el) => el.remove()); };
}
