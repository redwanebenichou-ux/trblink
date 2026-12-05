import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Download, GraduationCap, Mail, Phone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { useApplication, useApplicationDocuments, useSetApplicationStatus } from "@/hooks/use-applications";
import { useMyEvaluations } from "@/hooks/use-student";
import { storageUrl } from "@/lib/supabase";
import { downloadUrl, formatDate } from "@/lib/utils";

export default function CompanyApplicantDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";

  const { data: app, isLoading } = useApplication(id);
  const { data: docs } = useApplicationDocuments(id);
  const { data: evals } = useMyEvaluations(app?.students?.profiles?.id);
  const setStatus = useSetApplicationStatus();

  if (isLoading || !app) {
    return <Skeleton className="h-40 w-full rounded-2xl" />;
  }

  const stu = app.students as any;
  const profile = stu?.profiles;
  const opp = app.opportunities;
  const options = [
    { value: "pending", label: t("application.status.pending") },
    { value: "reviewing", label: t("appStatus.reviewing") },
    { value: "accepted", label: t("application.status.accepted") },
    { value: "rejected", label: t("application.status.rejected") },
  ];

  const decide = (status: string) => {
    setStatus.mutate(
      { applicationId: app.id, status },
      { onSuccess: () => toast.success(t("opp.decisionUpdated")), onError: (e) => toast.error(e.message) }
    );
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-1 px-0 text-muted">
          <Link to={`/company/opportunities/${opp?.id}/applicants`}><ArrowLeft /></Link>
        </Button>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {profile ? `${profile.first_name_ar || ""} ${profile.last_name_ar || ""}` : "—"}
        </h1>
        <p className="text-sm text-muted">
          {opp ? (fr ? opp.title_fr || opp.title_ar : opp.title_ar) : ""} • {formatDate(app.applied_at, i18n.language)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-blue-50 px-5 py-3">
        {options.map((o) => (
          <Button
            key={o.value}
            size="sm"
            variant={app.status === o.value ? "dark" : "outline"}
            loading={setStatus.isPending && setStatus.variables?.applicationId === app.id && setStatus.variables?.status === o.value}
            onClick={() => decide(o.value)}
          >
            {o.label}
          </Button>
        ))}
        <span className="ms-auto"><StatusBadge kind="application" status={app.status} /></span>
      </div>
      {opp?.type === "internship" && (
        <div className="rounded-xl border border-primary/15 bg-primary-50 px-4 py-3 text-sm">
          <p className="font-bold text-primary">
            {app.supervision_track === "dual" || app.university_mentor_paid
              ? (fr ? "Double encadrement : entreprise et université" : "إشراف ثنائي: المؤسسة والجامعة")
              : (fr ? "Encadrement par l'entreprise" : "إشراف المؤسسة")}
          </p>
          {(app.supervision_track === "dual" || app.university_mentor_paid) && (
            <p className="mt-1 text-muted">
              {fr ? "Enseignant universitaire" : "الأستاذ الجامعي"}: {app.teachers?.profiles
                ? `${app.teachers.profiles.first_name_ar || ""} ${app.teachers.profiles.last_name_ar || ""}`
                : (fr ? "À attribuer" : "بانتظار التعيين")}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card-base space-y-4 p-6">
          <h2 className="text-base font-bold text-foreground">{t("profile.personalInfo")}</h2>
          <div className="space-y-2 text-sm">
            {profile?.email && (
              <p className="flex items-center gap-2 text-muted"><Mail className="h-4 w-4 text-primary" /> {profile.email}</p>
            )}
            {profile?.phone && (
              <p className="flex items-center gap-2 text-muted" dir="ltr"><Phone className="h-4 w-4 text-primary" /> {profile.phone}</p>
            )}
            <p className="flex items-center gap-2 text-muted">
              <GraduationCap className="h-4 w-4 text-primary" />
              {stu?.universities?.name_ar || ""} • {stu?.faculties?.name_ar || ""} • {stu?.specializations?.name_ar || ""}
            </p>
            {stu?.academic_levels?.code && (
              <p className="flex items-center gap-2 text-muted">
                <UserRound className="h-4 w-4 text-primary" />
                {fr ? stu.academic_levels.label_fr : stu.academic_levels.label_ar} • GPA {stu?.gpa ?? "—"}
              </p>
            )}
            {stu?.expected_graduation && (
              <p className="text-xs text-muted">{t("profile.expectedGraduation")}: {stu.expected_graduation.slice(0, 7)}</p>
            )}
          </div>
        </section>

        <section className="card-base space-y-4 p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-foreground">{t("opp.coverLetter")}</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{app.cover_letter || "—"}</p>

          <h3 className="pt-2 text-sm font-bold text-foreground">{t("opp.attachedDocuments")}</h3>
          <div className="space-y-2">
            {docs?.length ? (
              docs.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted-background px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">{d.file_name}</p>
                    <p className="text-xs text-muted">{d.doc_type}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => downloadUrl(storageUrl(d.file_url), d.file_name)}>
                    <Download />
                    {t("common.download")}
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted">{t("common.noData")}</p>
            )}
          </div>
        </section>
      </div>

      <div className="card-base space-y-3 p-6">
        <h2 className="text-base font-bold text-foreground">{t("nav.evaluations")}</h2>
        {evals?.length ? (
          evals.map((ev) => (
            <div key={ev.id} className="rounded-xl bg-muted-background p-4 text-sm">
              <p className="font-bold text-foreground">{t("nav.evaluations")}</p>
              <p className="mt-1 text-muted">
                {t("eval.attendance")}: {ev.attendance} • {t("eval.professionalism")}: {ev.professionalism} •{" "}
                {t("eval.technicalSkills")}: {ev.technical_skills} • {t("eval.communication")}: {ev.communication} •{" "}
                {t("eval.teamwork")}: {ev.teamwork}
              </p>
              {ev.overall_performance && <p className="mt-1 text-muted">{t("eval.overall")}: {ev.overall_performance}</p>}
              {ev.comments && <p className="mt-2 italic text-muted">"{ev.comments}"</p>}
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">{t("common.noData")}</p>
        )}
      </div>
    </div>
  );
}