// How long the slot is still held, counted down from the moment the server gave.
export default function AioCountdown({ ms }) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (n) => String(n).padStart(2, "0");
  return (
    <p className="text-sm text-muted-foreground">
      המועד שמור עוד <span dir="ltr" className="inline-block font-semibold tabular-nums text-foreground">{pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</span>
    </p>
  );
}