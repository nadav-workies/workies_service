// A range of hours always reads left to right, also inside Hebrew text.
export default function AioTimeRange({ start, end, className }) {
  return <span dir="ltr" className={`inline-block tabular-nums ${className || ""}`}>{start}–{end}</span>;
}