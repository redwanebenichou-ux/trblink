import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Briefcase, Check, Eye, Search, Type, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { TypeBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useOpportunities, useModerateOpportunity } from "@/hooks/use-opportunities";
import { formatDate } from "@/lib/utils";

export default function AdminOpportunities() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const moderate = useModerateOpportunity();

  const { data, isLoading } = useOpportunities(
    { status, pageSize: 200, search: q || undefined },
    true
  );

  const runApprove = (id: string, approve: boolean) =>
    moderate.mutate(
      { id, approve },
      {
        onSuccess: () => toast.success(approve ? t("admin.opportunityApproved") : t("admin.opportunityRejected")),
        onError: (e) => toast.error(e.message),
      }
    );

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.opportunities")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.all")}</SelectItem>
              <SelectItem value="pending">{t("opp.pending")}</SelectItem>
              <SelectItem value="active">{t("opp.active")}</SelectItem>
              <SelectItem value="rejected">{t("opp.rejected")}</SelectItem>
              <SelectItem value="filled">{t("opp.filled")}</SelectItem>
              <SelectItem value="closed">{t("opp.closed")}</SelectItem>
              <SelectItem value="draft">{t("opp.draft")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {data?.data.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.data.map((o: any) => (
            <div key={o.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                  {o.type === "job" ? <Type className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">{fr ? o.title_fr || o.title_ar : o.title_ar}</p>
                  <p className="truncate text-xs text-muted">
                    {o.companies?.company_name || "—"} • {o.specializations?.name_ar || "—"} • {formatDate(o.created_at, i18n.language)}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                    <TypeBadge type={o.type} />
                    <Eye className="h-3.5 w-3.5" /> {o.views}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge kind="opportunity" status={o.status} />
                {o.status === "pending" && (
                  <>
                    <Button size="sm" onClick={() => runApprove(o.id, true)}>
                      <Check /> {t("admin.approve")}
                    </Button>
                    <Button size="sm" variant="outline" className="text-danger" onClick={() => runApprove(o.id, false)}>
                      <X /> {t("admin.reject")}
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title={t("dash.noOpportunities")} />
      )}
    </div>
  );
}