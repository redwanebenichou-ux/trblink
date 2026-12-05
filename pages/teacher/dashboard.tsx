import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, ClipboardCheck, GraduationCap, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useAuth } from "@/hooks/use-auth";
import { useTeacherInternships, useTeacherStudents } from "@/hooks/use-teacher";
import { useWorkshops } from "@/hooks/use-workshops";
import { useTeacherPayments } from "@/hooks/use-student";
import { formatDate } from "@/lib/utils";

export default function TeacherDashboard() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const uid = profile?.id;
  const name = `${profile?.first_name_ar || ""} ${profile?.last_name_ar || ""}`.trim() || profile?.email;

  const { data: students } = useTeacherStudents(uid);
  const { data: internships } = useTeacherInternships(uid);
  const { data: workshops } = useWorkshops(undefined, uid);
  const { data: payments } = useTeacherPayments();

  const revenue = payments?.reduce((s, p) => s + (p.instructor_amount || 0), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t("dash.welcomeBack")}, {name} 👋
          </h1>
          <p className="mt-1 text-sm text-muted">{t("about.target2")}</p>
        </div>
        <Button asChild size="sm">
          <Link to="/teacher/workshops/new">
            <CalendarDays />
            {t("nav.newWorkshop")}
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("nav.students")} value={students?.length ?? 0} icon={<GraduationCap />} />
        <StatCard label={t("nav.internships")} value={internships?.length ?? 0} icon={<ClipboardCheck />} tone="info" />
        <StatCard label={t("nav.workshops")} value={workshops?.length ?? 0} icon={<CalendarDays />} tone="accent" />
        <StatCard label={t("nav.earnings")} value={`${revenue} DZD`} icon={<Wallet />} tone="success" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("nav.workshops")}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/teacher/workshops">{t("common.viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {workshops?.slice(0, 4).length ? (
              workshops.slice(0, 4).map((w) => (
                <Link key={w.id} to="/teacher/workshops" className="card-base flex items-center justify-between gap-3 p-4">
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

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("nav.internshipsFollow")}</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/teacher/internships">{t("common.viewAll")}</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {internships?.slice(0, 4).length ? (
              internships.slice(0, 4).map((a) => (
                <Link key={a.id} to="/teacher/internships" className="card-base flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {a.students?.profiles ? `${a.students.profiles.first_name_ar || ""} ${a.students.profiles.last_name_ar || ""}` : "—"}
                    </p>
                    <p className="text-xs text-muted">
                      {fr ? a.opportunities?.title_fr || a.opportunities?.title_ar : a.opportunities?.title_ar}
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
      </div>
    </div>
  );
}