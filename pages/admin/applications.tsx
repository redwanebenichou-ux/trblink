import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, FileText, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { useAdminApplications } from "@/hooks/use-applications";
import { formatDate } from "@/lib/utils";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTeachers } from "@/hooks/use-admin";
import { supabase } from "@/lib/supabase";

const TYPE_LABEL = { internship: "تربص / Stage", job: "وظيفة / Emploi" } as const;

export default function AdminApplications() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { data, isLoading } = useAdminApplications();
  const { data: teachers } = useTeachers();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [assigning, setAssigning] = useState<string | null>(null);

  const assignTeacher = async (applicationId: string, teacherId: string) => {
    if (!teacherId || teacherId === "unassigned") return;
    setAssigning(applicationId);
    const { error } = await supabase.rpc("admin_assign_application_teacher", {
      p_application_id: applicationId,
      p_teacher_id: teacherId,
    });
    setAssigning(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("common.savedSuccessfully"));
    void queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
    void queryClient.invalidateQueries({ queryKey: ["teacher-internships"] });
    void queryClient.invalidateQueries({ queryKey: ["applications"] });
  };

  const rows = (data || []).filter((a) => {
    if (!q) return true;
    const student = `${a.students?.profiles?.first_name_ar || ""} ${a.students?.profiles?.last_name_ar || ""}`.toLowerCase();
    const opp = (a.opportunities?.title_ar || "").toLowerCase();
    const email = (a.students?.profiles?.email || "").toLowerCase();
    return student.includes(q.toLowerCase()) || opp.includes(q.toLowerCase()) || email.includes(q.toLowerCase());
  });

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.applications")}</h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {rows.length ? (
        <div className="card-base overflow-x-auto p-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-start text-muted">
                <th className="px-4 py-3 text-start font-bold">{t("admin.students")}</th>
                <th className="px-4 py-3 text-start font-bold">{t("opp.type")}</th>
                <th className="px-4 py-3 text-start font-bold">{t("nav.workshops")}</th>
                <th className="px-4 py-3 text-start font-bold">{t("admin.issueDate")}</th>
                <th className="px-4 py-3 text-start font-bold">{t("admin.status")}</th>
                <th className="px-4 py-3 text-start font-bold">{fr ? "Encadrement" : "الإشراف"}</th>
                <th className="px-4 py-3 text-start font-bold">{fr ? "Enseignant universitaire" : "الأستاذ الجامعي"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3 font-bold text-foreground">
                    {a.students?.profiles ? `${a.students.profiles.first_name_ar || ""} ${a.students.profiles.last_name_ar || ""}` : "—"}
                    <p className="text-xs font-normal text-muted" dir="ltr">{a.students?.profiles?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-muted">{a.opportunities?.type ? TYPE_LABEL[a.opportunities.type] : "—"}</td>
                  <td className="px-4 py-3 text-muted">
                    {fr
                      ? a.opportunities?.title_fr || a.opportunities?.title_ar || "—"
                      : a.opportunities?.title_ar || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDate(a.applied_at, i18n.language)}</td>
                  <td className="px-4 py-3"><StatusBadge kind="application" status={a.status} /></td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {a.opportunities?.type === "internship"
                      ? a.supervision_track === "dual"
                        ? (fr ? `Double · ${a.teacher_id ? "enseignant attribué" : "enseignant à attribuer"}` : `ثنائي · ${a.teacher_id ? "أستاذ معيّن" : "بانتظار تعيين الأستاذ"}`)
                        : a.university_mentor_paid
                          ? (fr ? "Double (payé)" : "ثنائي (مدفوع)")
                          : a.university_mentor_requested
                            ? (fr ? "Paiement en attente" : "الدفع قيد التأكيد")
                            : (fr ? "Entreprise" : "المؤسسة")
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {a.opportunities?.type === "internship" && (a.supervision_track === "dual" || a.university_mentor_paid) ? (
                      <Select
                        value={a.teacher_id || "unassigned"}
                        onValueChange={(teacherId) => void assignTeacher(a.id, teacherId)}
                        disabled={assigning === a.id}
                      >
                        <SelectTrigger className="min-w-40"><SelectValue placeholder={fr ? "Attribuer" : "تعيين"} /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned" disabled>{fr ? "Enseignant à attribuer" : "بانتظار التعيين"}</SelectItem>
                          {(teachers || []).filter((teacher) =>
                            (teacher.status === "active" || teacher.id === a.teacher_id) &&
                            teacher.university_id === a.students?.university_id
                          ).map((teacher) => (
                            <SelectItem key={teacher.id} value={teacher.id}>
                              {teacher.profiles
                                ? `${teacher.profiles.first_name_ar || ""} ${teacher.profiles.last_name_ar || ""}`
                                : teacher.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {a.opportunities?.company_id && (
                      <Link to="/admin/users" className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                        {t("admin.viewProfile")} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon={<FileText className="h-6 w-6" />} title={t("common.noData")} />
      )}
    </div>
  );
}