import { cn } from "@/lib/utils";

export default function Field({ label, htmlFor, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium">{label}</label>
      {children}
    </div>
  );
}