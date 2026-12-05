import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { GraduationCap, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useTeacherStudents } from "@/hooks/use-teacher";
import { formatDate } from "@/lib/utils";

export default function TeacherStudents() {
  const { t, i18n } = useTranslation();
  const { profile } = useAuth();
  const { data, isLoading } = useTeacherStudents(profile?.id);

  const byStudent = new Map<string, { name: string; university?: string; count: number; lastDate: string | null }>();
  (data || []).forEach((e) => {
    const st = e.students as any;
    const id = st?.id;
    if (!id) return;
    const name = st?.profiles ? `${st.profiles.first_name_ar || ""} ${st.profiles.last_name_ar || ""}`.trim() : "—";
    const uni = st?.universities?.name_ar;
    const prev = byStudent.get(id);
    if (prev) prev.count += 1;
    else byStudent.set(id, { name, university: uni, count: 1, lastDate: e.created_at ?? null });
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.students")}</h1>

      {isLoading ? (
        <LoadingScreen />
      ) : byStudent.size === 0 ? (
        <EmptyState icon={<GraduationCap className="h-6 w-6" />} title={t("dash.noData")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from(byStudent.entries()).map(([id, st]) => (
            <div key={id} className="card-base flex items-center gap-4 p-5">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="text-base">
                  {st.name.replace(/\s+/g, "").slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-foreground">{st.name}</p>
                <p className="text-xs text-muted">{st.university || "—"}</p>
                <p className="mt-1 text-[11px] text-muted">
                  {st.count} {t("dash.stats.applications")} • {st.lastDate ? formatDate(st.lastDate, i18n.language) : "—"}
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link to="/teacher/evaluations">
                  <Star />
                  {t("eval.title")}
                </Link>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}