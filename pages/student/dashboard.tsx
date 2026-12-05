import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Award, Briefcase, CalendarDays, FileText, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { OpportunityCard } from "@/components/shared/opportunity-card";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { useAuth } from "@/hooks/use-auth";
import { useOpportunities } from "@/hooks/use-opportunities";
import { useStudentApplications } from "@/hooks/use-applications";
import { useMyRegistrations, useWorkshops } from "@/hooks/use-workshops";
import { formatDate } from "@/lib/utils";

export default function StudentDashboard() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const uid = profile?.id;

  const { data: opps } = useOpportunities({ pageSize: 3 });
  const { data: applications } = useStudentApplications(uid);
  const { data: registrations } = useMyRegistrations(uid);
  const { data: workshops } = useWorkshops("published");

  const accepted = applications?.filter((a) => a.status === "accepted").length ?? 0;
  const name = `${profile?.first_name_ar || ""} ${profile?.last_name_ar || ""}`.trim() || profile?.email;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("dash.welcomeBack")}, {name} 👋
          </h1>
          <p className="mt-1 text-sm text-muted">{t("landing.heroTagline")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/opportunities">
              <Briefcase />
              {t("opp.applyBtn")}
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/workshops">
              <CalendarDays />
              {t("workshop.register")}
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("dash.stats.applications")} value={applications?.length ?? 0} icon={<FileText />} />
        <StatCard label={t("dash.stats.acceptedApplications")} value={accepted} icon={<Award />} tone="success" />
        <StatCard label={t("dash.stats.workshopsRegistered")} value={registrations?.length ?? 0} icon={<GraduationCap />} tone="info" />
        <StatCard label={t("dash.stats.newOpportunities")} value={opps?.count ?? 0} icon={<Briefcase />} tone="accent" />
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-foreground">{t("dash.recommended")}</h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/opportunities">
              {t("common.viewAll")}
              <ArrowLeft className="rtl-flip" />
            </Link>
          </Button>
        </div>
        {opps?.data?.length ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {opps.data.slice(0, 3).map((o) => (
              <OpportunityCard key={o.id} opp={o} />
            ))}
          </div>
        ) : (
          <EmptyState title={t("dash.noOpportunities")} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("dash.recentApplications")}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/student/applications">{t("common.viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {applications?.slice(0, 4).length ? (
              applications.slice(0, 4).map((a) => (
                <Link
                  key={a.id}
                  to="/student/applications"
                  className="card-base flex items-center justify-between gap-3 p-4 transition hover:shadow-card"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {fr ? a.opportunities?.title_fr || a.opportunities?.title_ar : a.opportunities?.title_ar}
                    </p>
                    <p className="text-xs text-muted">
                      {a.opportunities?.companies?.company_name} • {formatDate(a.applied_at, i18n.language)}
                    </p>
                  </div>
                  <StatusBadge kind="application" status={a.status} />
                </Link>
              ))
            ) : (
              <EmptyState title={t("dash.noApplications")} />
            )}
          </div>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("dash.upcomingWorkshops")}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/student/workshops">{t("common.viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {(workshops ?? []).filter((w) => w.status === "published").slice(0, 4).length ? (
              (workshops ?? [])
                .filter((w) => w.status === "published")
                .slice(0, 4)
                .map((w) => (
                  <Link
                    key={w.id}
                    to={`/workshops/${w.id}`}
                    className="card-base flex items-center justify-between gap-3 p-4 transition hover:shadow-card"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {fr ? w.title_fr || w.title_ar : w.title_ar}
                      </p>
                      <p className="text-xs text-muted">{formatDate(w.date, i18n.language)}</p>
                    </div>
                    <StatusBadge kind="workshop" status={w.status} />
                  </Link>
                ))
            ) : (
              <EmptyState title={t("dash.noWorkshops")} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}