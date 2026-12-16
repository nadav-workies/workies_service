import { useEffect, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { canManageLeads } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import DailyOfficeLeadRow, { STATUSES } from "@/components/landing/DailyOfficeLeadRow";
import LeadsArchive from "@/components/landing/LeadsArchive";
import LeadsExportButton from "@/components/landing/LeadsExportButton";
import campaigns from "@/components/landing/campaigns";
import { RegistrantHistoryFilter, isOwner, matchesFilter } from "@/components/landing/claude/RegistrantHistory";

export default function LeadsReport({ campaign = "office", embedded = false, status = "", onClearStatus, isEvent = false }) {
  const config = campaigns[campaign];
  const client = useQueryClient();
  const { data: user, isPending: loadingUser } = useQuery({ queryKey: ["landing-manager"], queryFn: () => base44.auth.me() });
  const allowed = canManageLeads(user);
  const { data, isPending, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ["landing-leads", config.entity, status], enabled: allowed, initialPageParam: null,
    queryFn: ({ pageParam }) => base44.entities[config.entity].filter(status ? { status } : { status: { $ne: "not_relevant" } }, { sort: "-created_date", limit: 30, ...(pageParam ? { cursor: pageParam } : {}) }),
    getNextPageParam: page => page.has_more ? page.next_cursor : undefined,
  });
  // Internal "already known" indicator for the Claude workshop, Nadav only. The function answers 403 to anyone else.
  const [knownFilter, setKnownFilter] = useState("");
  const { data: history, refetch: refetchHistory } = useQuery({
    queryKey: ["registrant-history", campaign], enabled: campaign === "claude_marketing" && isOwner(user), staleTime: 60_000,
    queryFn: async () => (await base44.functions.invoke("registrantHistory", {})).data,
  });
  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: ["landing-leads", config.entity] }), client.invalidateQueries({ queryKey: ["landing-stats", campaign] }), ...(history ? [refetchHistory()] : [])]);
  useEffect(() => {
    if (!allowed) return;
    return base44.entities[config.entity].subscribe(() => { client.invalidateQueries({ queryKey: ["landing-leads", config.entity] }); client.invalidateQueries({ queryKey: ["landing-stats", campaign] }); });
  }, [allowed, client, config.entity, campaign]);
  if (loadingUser) return <p role="status" className="py-12 text-center">טוענים…</p>;
  if (!allowed) return <Navigate to="/" replace />;
  const allLeads = data?.pages.flatMap(page => page.items) || [];
  const leads = allLeads.filter(lead => matchesFilter(history, lead, knownFilter));
  return <div dir="rtl" className="max-w-3xl mx-auto space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">הנרשמים: {config.title}</h2><p className="text-muted-foreground">רשימת פניות נפרדת לפי סוג ההתנסות</p></div><div className="flex flex-wrap gap-2"><LeadsExportButton entity={config.entity} title={config.title} />{!embedded && <Button asChild variant="outline" className="h-11"><Link to="/landing-pages">לניהול דפי הנחיתה</Link></Button>}</div></div>
    {status && <div className="flex flex-wrap items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm"><span>מסונן לפי סטטוס: <b>{STATUSES[status] || status}</b></span>{onClearStatus && <Button variant="outline" size="sm" onClick={onClearStatus}>הצגת הכל</Button>}</div>}
    <RegistrantHistoryFilter history={history} leads={allLeads} value={knownFilter} onChange={setKnownFilter} />
    {isPending ? <p role="status" className="py-12 text-center">טוענים פניות…</p> : error ? <div role="alert" className="border rounded-xl p-5"><p>לא ניתן לטעון את הפניות כרגע.</p><Button variant="outline" onClick={refresh} className="mt-3">ניסיון נוסף</Button></div> : leads.length ? leads.map(lead => <DailyOfficeLeadRow key={lead.id} lead={lead} onSaved={refresh} entity={config.entity} category={config.title} canDelete={user?.role === "admin"} rsvpCampaign={isEvent ? campaign : ""} history={history?.matches?.[lead.id]} />) : <div className="text-center border border-dashed rounded-xl p-8 space-y-2"><h2 className="font-bold">עדיין אין פניות</h2><p className="text-muted-foreground">שתפו את קישור ההתנסות, והפניות יופיעו כאן.</p>{!embedded && <Link to="/landing-pages" className="text-primary underline inline-flex min-h-11 items-center">לשיתוף העמוד</Link>}</div>}
    {hasNextPage && <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="h-11 w-full">{isFetchingNextPage ? "טוענים…" : "טעינת פניות נוספות"}</Button>}
    {!status && <LeadsArchive entity={config.entity} category={config.title} onSaved={refresh} canDelete={user?.role === "admin"} />}
  </div>;
}