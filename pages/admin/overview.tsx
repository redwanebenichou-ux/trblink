import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Activity, Building2, Briefcase, GraduationCap, Presentation, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useStudents } from "@/hooks/use-admin";
import { useTeachers } from "@/hooks/use-admin";
import { useCompanies } from "@/hooks/use-admin";
import { useAuditLogs } from "@/hooks/use-admin";
import { useAllWorkshops } from "@/hooks/use-workshops";
import { useAdminApplications } from "@/hooks/use-applications";
import { useOpportunities } from "@/hooks/use-opportunities";
import { formatDate } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

export default function AdminOverview() {
  const { t, i18n } = useTranslation();
  const { data: students } = useStudents();
  const { data: teachers } = useTeachers();
  const { data: companies } = useCompanies();
  const { data: oppsRes } = useOpportunities({ status: "all", pageSize: 500 }, true);
  const { data: workshops } = useAllWorkshops();
  const { data: apps } = useAdminApplications();
  const { data: logs } = useAuditLogs();
  const { data: revenueData, isError: revenueError, isLoading: revenueLoading } = useQuery({
    queryKey: ["admin-revenue"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_admin_revenue");
      if (error) throw error;
      return data as Record<string, number>;
    },
  });

  const workshopRevenue = Number(revenueData?.workshops || 0);
  const supervisionRevenue = Number(revenueData?.supervision || 0);
  const certificateRevenue = Number(revenueData?.certificates || 0);
  const reportCommission = Number(revenueData?.reports || 0);
  const universitySubscriptions = Number(revenueData?.university_subscriptions || 0);
  const companySubscriptions = Number(revenueData?.company_subscriptions || 0);
  const revenue = Number(revenueData?.platform_total || 0);
  const pendingTeachers = teachers?.filter((t) => t.status === "pending") ?? [];
  const pendingWorkshops = workshops?.filter((w) => w.status === "pending") ?? [];
  const pendingOpps = oppsRes?.data.filter((o) => o.status === "pending") ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.overview")}</h1>
          <p className="mt-1 text-sm text-muted">{t("admin.recentActivity")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/teachers">{t("admin.approveTeacher")}</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link to="/admin/universities">{t("admin.newUniversity")}</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label={t("admin.totalStudents")} value={students?.length ?? 0} icon={<GraduationCap />} />
        <StatCard label={t("admin.totalTeachers")} value={teachers?.length ?? 0} icon={<Presentation />} tone="info" />
        <StatCard label={t("admin.totalCompanies")} value={companies?.length ?? 0} icon={<Building2 />} tone="accent" />
        <StatCard label={t("admin.totalOpportunities")} value={oppsRes?.data.length ?? 0} icon={<Briefcase />} tone="info" />
        <StatCard label={t("admin.totalApplications")} value={apps?.length ?? 0} icon={<Activity />} tone="success" />
        <StatCard label={t("admin.totalRevenue")} value={revenueLoading ? "…" : `${revenue} DZD`} icon={<Wallet />} tone="accent" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-base p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">{t("admin.pendingTeacherAccounts")}</h2>
            {pendingTeachers.length > 0 && (
              <StatusBadge kind="profile" status="pending" />
            )}
          </div>
          <div className="space-y-3">
            {pendingTeachers.length ? (
              pendingTeachers.slice(0, 5).map((tch) => (
                <div key={tch.id} className="rounded-xl bg-muted-background p-4">
                  <p className="font-bold text-foreground">
                    {tch.profiles ? `${tch.profiles.first_name_ar || ""} ${tch.profiles.last_name_ar || ""}` : "—"}
                  </p>
                  <p className="text-xs text-muted">
                    {tch.universities?.name_ar || ""} • {tch.specializations?.name_ar || ""}
                  </p>
                  <Button asChild size="sm" variant="outline" className="mt-2">
                    <Link to="/admin/teachers">{t("admin.viewProfile")}</Link>
                  </Button>
                </div>
              ))
            ) : (
              <EmptyState title={t("common.noData")} />
            )}
          </div>
        </section>

        <section className="card-base p-6">
          <h2 className="mb-3 text-base font-bold text-foreground">{t("admin.recentActivity")}</h2>
          <div className="space-y-3">
            {logs?.length ? (
              logs.slice(0, 8).map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <p className="min-w-0 truncate text-muted">
                    <span className="font-bold text-foreground">{l.action}</span> • {l.entity_type} {l.entity_id || ""}
                  </p>
                  <p className="shrink-0 text-xs text-muted">{formatDate(l.created_at, i18n.language)}</p>
                </div>
              ))
            ) : (
              <EmptyState title={t("common.noData")} />
            )}
          </div>
          {workshops && workshops.length > 0 && (
            <p className="mt-3 border-t border-slate-50 pt-3 text-sm text-muted">
              {t("admin.totalWorkshops")}: <b className="text-foreground">{workshops.length}</b>
              {" • "}
              {t("admin.workshopRevenue")}: <b className="text-foreground">{workshopRevenue} DZD</b>
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-50 pt-3">
            <Link to="/admin/workshops" className="rounded-full bg-accent-light px-3 py-1 text-xs font-bold text-accent-dark transition hover:bg-accent hover:text-white">
              {t("admin.moderationWorkshops")}: {pendingWorkshops.length}
            </Link>
            <Link to="/admin/opportunities" className="rounded-full bg-accent-light px-3 py-1 text-xs font-bold text-accent-dark transition hover:bg-accent hover:text-white">
              {t("admin.moderationOpportunities")}: {pendingOpps.length}
            </Link>
            <Link to="/admin/teachers" className="rounded-full bg-accent-light px-3 py-1 text-xs font-bold text-accent-dark transition hover:bg-accent hover:text-white">
              {t("admin.moderationTeachers")}: {pendingTeachers.length}
            </Link>
          </div>
        </section>
      </div>
      <section className="card-base p-5 sm:p-6">
        <h2 className="mb-4 text-base font-bold text-foreground">{i18n.language === "fr" ? "Détail des revenus confirmés" : "تفصيل الإيرادات المؤكدة"}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {[
            [i18n.language === "fr" ? "Abonnements universités" : "اشتراكات الجامعات", universitySubscriptions],
            [i18n.language === "fr" ? "Abonnements entreprises" : "اشتراكات المؤسسات", companySubscriptions],
            [i18n.language === "fr" ? "Encadrement universitaire" : "خدمات الإشراف الجامعي", supervisionRevenue],
            [i18n.language === "fr" ? "Certificats de stage" : "شهادات التربص", certificateRevenue],
            [i18n.language === "fr" ? "Commissions des rapports" : "عمولات تحميل التقارير", reportCommission],
            [i18n.language === "fr" ? "Commissions ateliers/cours" : "عمولات الورشات والدورات", workshopRevenue],
          ].map(([label, amount]) => (
            <div key={String(label)} className="rounded-xl bg-muted-background p-4">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-1 text-lg font-extrabold text-foreground">{Number(amount).toLocaleString("fr-DZ")} DZD</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">
          {revenueLoading
            ? (i18n.language === "fr" ? "Chargement des revenus confirmés…" : "جارٍ تحميل الإيرادات المؤكدة…")
            : revenueError
            ? (i18n.language === "fr" ? "Impossible de charger les revenus. Appliquez la migration des services." : "تعذر تحميل بيانات الإيرادات. تحقق من تطبيق ترحيل قاعدة البيانات.")
            : (i18n.language === "fr" ? "Seuls les paiements confirmés sont comptabilisés. Les virements aux auteurs sont suivis séparément." : "يُحتسب المؤكد فقط؛ وتُتابع مستحقات أصحاب التقارير بصورة منفصلة.")}
        </p>
      </section>
    </div>
  );
}