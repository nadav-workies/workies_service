import { Link } from "react-router-dom";
import { Pill, Table } from "@/components/mailing-mockup/shared";
import { formatDate } from "@/components/messages/messageConfig";
import { STATUS, styleOf } from "@/lib/mailingFlow";

export default function MailingsTable({ rows }) {
  return <Table head={["קמפיין", "כותרת", "עמוד דיוור", "רשימה", "סטטוס", "נשלחו", "עודכן"]}>
    {rows.map((m) => <tr key={m.id} className="hover:bg-muted/40">
      <td className="px-3 py-2.5 font-medium"><Link to={`/mailing/campaigns/${m.id}`} className="text-primary hover:underline">{m.campaign || "ללא שם"}</Link></td>
      <td className="px-3 py-2.5">{m.headline || "—"}</td>
      <td className="px-3 py-2.5">{styleOf(m.style)?.name || "—"}</td>
      <td className="px-3 py-2.5">{m.list_name || "—"}</td>
      <td className="px-3 py-2.5"><Pill tone={STATUS[m.status]?.tone}>{STATUS[m.status]?.label}</Pill></td>
      <td className="px-3 py-2.5 tabular-nums">{m.status === "draft" ? "—" : `${m.sent_count || 0} / ${m.total || 0}`}</td>
      <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">{formatDate(m.updated_date)}</td>
    </tr>)}
  </Table>;
}