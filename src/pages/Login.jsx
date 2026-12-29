import { useState } from "react";
import { LogIn, UserRound } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import StaffLogin from "@/components/auth/StaffLogin";
import CustomerIdentify from "@/components/auth/CustomerIdentify";
import { takePath } from "@/lib/customerSession";

const link = "min-h-11 font-semibold text-foreground underline underline-offset-4";

// Customers identify with an AIO code. The Base44 sign-in stays here for the team only.
export default function Login() {
  const params = new URLSearchParams(window.location.search);
  const [staff, setStaff] = useState(params.has("staff") || params.has("returnTo"));
  const swap = <button type="button" className={link} onClick={() => setStaff(!staff)}>{staff ? "כניסת לקוחות" : "כניסת צוות Workies"}</button>;
  return <div dir="rtl">{staff ? (
    <AuthLayout key="staff" icon={LogIn} title="כניסת צוות" subtitle="לצוות Workies בלבד" footer={swap}><StaffLogin /></AuthLayout>
  ) : (
    <AuthLayout key="customer" icon={UserRound} title="האזור האישי" subtitle="ללקוחות המתחם: קריאות שירות והזמנת חדרים" footer={swap}>
      <CustomerIdentify onDone={() => window.location.assign(takePath())} />
    </AuthLayout>
  )}</div>;
}
