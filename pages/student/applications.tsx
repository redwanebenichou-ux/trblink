import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useStudentApplications } from "@/hooks/use-applications";
import { formatDate } from "@/lib/utils";

export default function StudentApplications() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const { data, isLoading } = useStudentApplications(profile?.id);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.applications")}</h1>

      {isLoading ? (
        <LoadingScreen />
      ) : !data?.length ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={t("dash.noApplications")}
          action={
            <Button asChild>
              <Link to="/student/opportunities">{t("opp.applyBtn")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {data.map((a) => (
            <div key={a.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <Link to={`/opportunities/${a.opportunity_id}`} className="text-base font-bold text-foreground hover:text-primary">
                    {fr ? a.opportunities?.title_fr || a.opportunities?.title_ar : a.opportunities?.title_ar}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">
                    {a.opportunities?.companies?.company_name} • {formatDate(a.applied_at, i18n.language)}
                  </p>
                  {a.opportunities?.type && (
                    <p className="mt-0.5 text-[11px] text-muted">
                      {a.opportunities.type === "internship" ? t("opp.internship") : t("opp.job")}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {a.status === "cancelled" && <X className="h-4 w-4 text-muted" />}
                <StatusBadge kind="application" status={a.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}