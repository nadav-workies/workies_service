import { useEffect, useRef } from "react";

// Shows the embedded booking page as it will look on a website, growing with its content.
export default function BookingEmbedPreview({ src }) {
  const frame = useRef(null);
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin === window.location.origin && e.data?.type === "workies-book-height" && frame.current) frame.current.style.height = `${e.data.height}px`;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return <iframe ref={frame} key={src} src={src} title="תצוגה מקדימה של ההטמעה" className="w-full rounded-xl border border-border bg-background" style={{ minHeight: 700 }} />;
}