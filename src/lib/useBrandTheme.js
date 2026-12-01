import { useEffect } from "react";

// The brand palette sits on the page body while an app screen is open, so dialogs and menus
// (rendered outside the page) get it too. Landing pages never mount it and keep their own look.
export default function useBrandTheme() {
  useEffect(() => {
    document.body.classList.add("brand-theme");
    return () => document.body.classList.remove("brand-theme");
  }, []);
}