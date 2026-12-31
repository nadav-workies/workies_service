import { Button } from "@/components/ui/button";
import AioField from "@/components/guest-aio/AioField";

const Tick = ({ checked, onChange, children }) => (
  <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />{children}
  </label>
);

// The customer's details. No account and no code: the booking continues straight from here.
export default function AioDetailsForm({ form, onChange, error, onSubmit }) {
  const bind = (key) => ({ value: form[key], onChange: (e) => onChange({ ...form, [key]: e.target.value }) });
  const at = (field) => (error?.field === field ? error.message : null);
  const tick = (key) => ({ checked: form[key], onChange: (v) => onChange({ ...form, [key]: v }) });
  const ltr = { dir: "ltr", style: { textAlign: "right" } };
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="min-w-0 space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <AioField label="שם פרטי" required autoComplete="given-name" {...bind("firstName")} error={at("firstName")} />
        <AioField label="שם משפחה" required autoComplete="family-name" {...bind("lastName")} error={at("lastName")} />
        <AioField label="טלפון" required type="tel" inputMode="tel" autoComplete="tel" {...ltr} {...bind("phone")} error={at("phone")} />
        <AioField label="מייל" required type="email" autoComplete="email" {...ltr} {...bind("email")} error={at("email")} />
        {!form.business && !form.noIsraeliId && <AioField label="ת.ז." required inputMode="numeric" {...ltr} {...bind("idNumber")} error={at("taxId")} />}
      </div>
      <div>
        <Tick {...tick("business")}>חשבונית על שם עסק</Tick>
        {form.business && (
          <div className="mb-2 grid gap-3 sm:grid-cols-2">
            <AioField label="שם העסק" required {...bind("businessName")} error={at("businessName")} />
            <AioField label="ח״פ" required inputMode="numeric" {...ltr} {...bind("companyId")} error={at("taxId")} />
            <AioField label="כתובת" className="sm:col-span-2" autoComplete="street-address" {...bind("address")} error={at("address")} />
          </div>
        )}
        <Tick {...tick("noIsraeliId")}>אין לי ת.ז ישראלית</Tick>
      </div>
      <AioField as="textarea" label="בקשות מיוחדות" maxLength={1000} {...bind("notes")} error={at("notes")} />
      <Tick {...tick("remember")}>לזכור את הפרטים במכשיר הזה</Tick>
      <Button type="submit" className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10">המשך</Button>
    </form>
  );
}