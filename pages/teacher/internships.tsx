import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ClipboardCheck, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useTeacherInternships } from "@/hooks/use-teacher";
import { formatDate } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function TeacherInternships() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const { data, isLoading } = useTeacherInternships(profile?.id);

  const mine = data || [];
  const pendingReview = mine.filter((a) => a.status === "accepted" || a.status === "reviewing");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.internships")}</h1>

      {isLoading ? (
        <LoadingScreen />
      ) : mine.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-6 w-6" />}
          title={t("dash.noApplications")}
          action={
            <Button asChild variant="outline">
              <Link to="/student/opportunities">{t("opp.viewDetails")}</Link>
            </Button>
          }
        />
      ) : (
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">{t("common.all")} ({mine.length})</TabsTrigger>
            <TabsTrigger value="active">{t("appStatus.accepted")} ({pendingReview.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="all">
            <TableList rows={mine} fr={fr} t={t} i18nLang={i18n.language} />
          </TabsContent>
          <TabsContent value="active">
            <TableList rows={pendingReview} fr={fr} t={t} i18nLang={i18n.language} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function TableList({ rows, fr, t, i18nLang }: { rows: any[]; fr: boolean; t: (k: string) => string; i18nLang: string }) {
  return (
    <div className="space-y-3">
      {rows.map((a) => {
        const student = a.students as any;
        const opp = a.opportunities as any;
        return (
          <div key={a.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-foreground">
                  {student?.profiles ? `${student.profiles.first_name_ar || ""} ${student.profiles.last_name_ar || ""}` : "—"}
                </p>
                <p className="text-xs text-muted">
                  {fr ? opp?.title_fr || opp?.title_ar || "" : opp?.title_ar || ""} • {formatDate(a.applied_at, i18nLang)}
                </p>
                <p className="mt-1 text-xs font-semibold text-primary">
                  {a.supervision_track === "dual" || a.university_mentor_paid
                    ? (fr ? "Double encadrement : suivi théorique + pratique" : "إشراف ثنائي: متابعة الجانب النظري والتطبيقي")
                    : (fr ? "Encadrement universitaire supplémentaire" : "إشراف جامعي إضافي")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge kind="application" status={a.status} />
              <Button asChild size="sm" variant="outline">
                <Link to="/teacher/evaluations">{t("eval.title")}</Link>
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}