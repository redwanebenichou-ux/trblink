import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Briefcase, Eye, FileText, PlusCircle, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useAuth } from "@/hooks/use-auth";
import { useCompanyStats } from "@/hooks/use-company";
import { useCompanyOpportunities } from "@/hooks/use-opportunities";
import { useCompanyApplications } from "@/hooks/use-applications";
import { formatDate } from "@/lib/utils";

export default function CompanyDashboard() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const companyId = profile?.id;
  const name = profile ? `${profile.first_name_ar || ""} ${profile.last_name_ar || ""}`.trim() || profile.email : "";

  const { data: stats } = useCompanyStats(companyId);
  const { data: opps } = useCompanyOpportunities(companyId);
  const { data: apps } = useCompanyApplications(companyId);

  const recent = (apps || []).slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("dash.welcomeBack")}, {name} 👋</h1>
          <p className="mt-1 text-sm text-muted">{t("admin.companies")}</p>
        </div>
        <Button asChild size="sm">
          <Link to="/company/opportunities/new">
            <PlusCircle />
            {t("nav.newOpportunity")}
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("dash.stats.activeOpportunities")} value={stats?.activeOpportunities ?? 0} icon={<Briefcase />} />
        <StatCard label={t("dash.stats.totalApplications")} value={stats?.applications ?? 0} icon={<FileText />} tone="info" />
        <StatCard label={t("dash.stats.accepted")} value={stats?.accepted ?? 0} icon={<ThumbsUp />} tone="success" />
        <StatCard label={t("opp.viewsCount").replace("{{count}}", "")} value={stats?.totalViews ?? 0} icon={<Eye />} tone="accent" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("nav.myOpportunities")}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/company/opportunities">{t("common.viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {opps?.length ? (
              opps.slice(0, 4).map((o: any) => (
                <Link key={o.id} to="/company/opportunities" className="card-base flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {fr ? o.title_fr || o.title_ar : o.title_ar}
                    </p>
                    <p className="text-xs text-muted">{o.views} {t("opp.viewsCount", { count: 0 })}</p>
                  </div>
                  <StatusBadge kind="opportunity" status={o.status} />
                </Link>
              ))
            ) : (
              <EmptyState title={t("dash.noOpportunities")} />
            )}
          </div>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("dash.recentApplications")}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/company/applicants">{t("common.viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {recent.length ? (
              recent.map((a) => {
                const st = a.students as any;
                return (
                  <Link key={a.id} to={`/company/applicants/${a.id}`} className="card-base flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {st?.profiles ? `${st.profiles.first_name_ar || ""} ${st.profiles.last_name_ar || ""}` : "—"}
                      </p>
                      <p className="text-xs text-muted">
                        {a.opportunities?.title_ar} • {formatDate(a.applied_at, i18n.language)}
                      </p>
                    </div>
                    <StatusBadge kind="application" status={a.status} />
                  </Link>
                );
              })
            ) : (
              <EmptyState title={t("dash.noApplications")} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}