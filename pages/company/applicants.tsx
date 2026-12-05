import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileUser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useCompanyApplications } from "@/hooks/use-applications";
import { useOpportunity } from "@/hooks/use-opportunities";
import { useSpecializations, useUniversities } from "@/hooks/use-catalog";
import { formatDate } from "@/lib/utils";

export default function CompanyApplicants() {
  const { id: oppId } = useParams();
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();

  const { data: opp } = useOpportunity(oppId);
  const { data: apps, isLoading } = useCompanyApplications(profile?.id);
  const { data: universities } = useUniversities();
  const { data: specializations } = useSpecializations();

  const [spec, setSpec] = useState("all");
  const [uni, setUni] = useState("all");
  const [status, setStatus] = useState("all");

  const rows = useMemo(() => {
    if (!apps || !oppId) return [];
    let r = apps.filter((a) => a.opportunity_id === oppId);
    if (spec !== "all") r = r.filter((a) => a.students?.specialization_id === spec);
    if (uni !== "all") r = r.filter((a) => a.students?.university_id === uni);
    if (status !== "all") r = r.filter((a) => a.status === status);
    return r;
  }, [apps, oppId, spec, uni, status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-1 px-0 text-muted">
            <Link to="/company/opportunities"><ArrowLeft /></Link>
          </Button>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("nav.applicants")} • {opp ? (fr ? opp.title_fr || opp.title_ar : opp.title_ar) : ""}
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={spec} onValueChange={setSpec}>
          <SelectTrigger className="w-48"><SelectValue placeholder={t("opp.specialization")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {specializations?.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name_ar}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={uni} onValueChange={setUni}>
          <SelectTrigger className="w-48"><SelectValue placeholder={t("opp.university")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {universities?.map((u) => (
              <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-48"><SelectValue placeholder={t("common.status")} /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.all")}</SelectItem>
            {["pending", "shortlisted", "accepted", "rejected"].map((st) => (
              <SelectItem key={st} value={st}>{t(`application.status.${st}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <LoadingScreen />
      ) : rows.length === 0 ? (
        <EmptyState icon={<FileUser className="h-6 w-6" />} title={t("dash.noApplications")} />
      ) : (
        <div className="space-y-3">
          {rows.map((a) => {
            const stu = a.students as any;
            return (
              <Link key={a.id} to={`/company/applicants/${a.id}`} className="card-base flex flex-wrap items-center justify-between gap-4 p-5 transition hover:border-primary/30">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-light font-extrabold text-accent-dark">
                    {(stu?.profiles?.first_name_ar || "؟")[0]}{(stu?.profiles?.last_name_ar || "")[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-bold text-foreground">
                      {stu?.profiles ? `${stu.profiles.first_name_ar || ""} ${stu.profiles.last_name_ar || ""}` : "—"}
                    </p>
                    <p className="text-xs text-muted">
                      {stu?.specializations?.name_ar || ""} • {stu?.universities?.name_ar || ""}
                      {a.students?.gpa ? ` • GPA ${a.students.gpa}` : ""}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{formatDate(a.applied_at, i18n.language)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge kind="application" status={a.status} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}