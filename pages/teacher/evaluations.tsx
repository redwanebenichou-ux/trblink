import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useTeacherInternships } from "@/hooks/use-teacher";
import { useTeacherEvaluations, useEvaluations } from "@/hooks/use-student";

const CRITERIA = [
  "attendance",
  "professionalism",
  "technicalSkills",
  "communication",
  "teamwork",
  "overallPerformance",
] as const;

export default function TeacherEvaluations() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const uid = profile?.id;
  const { data: internships, isLoading } = useTeacherInternships(uid);
  const { data: allEvals } = useEvaluations();
  const submitEval = useTeacherEvaluations();

  const students = useMemo(() => {
    const map = new Map<string, any>();
    (internships || []).forEach((a) => {
      const st = a.students as any;
      if (st?.id) map.set(st.id, st);
    });
    return Array.from(map.values());
  }, [internships]);

  const evaluatedIds = new Set((allEvals || []).filter((e) => e.teacher_id === uid).map((e) => e.student_id));

  const [selected, setSelected] = useState("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState("");

  const selectedStudent = students.find((s) => s.id === selected);

  const liveScore = (CRITERIA.reduce((sum, c) => sum + (ratings[c] ?? 0), 0) / 6) * 4;

  const submit = () => {
    if (!selected || !selectedStudent) return toast.error(t("common.error"));
    submitEval.mutate(
      {
        student_id: selected,
        attendance: ratings.attendance || 0,
        professionalism: ratings.professionalism || 0,
        technical_skills: ratings.technicalSkills || 0,
        communication: ratings.communication || 0,
        teamwork: ratings.teamwork || 0,
        overall_performance: ratings.overallPerformance || 0,
        comments,
      },
      {
        onSuccess: () => {
          toast.success(t("eval.submitted"));
          setRatings({});
          setComments("");
          setSelected("");
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.evaluations")}</h1>

      {students.length === 0 ? (
        <EmptyState title={t("dash.noData")} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="card-base space-y-5 p-6">
              <div className="space-y-1.5">
                <Label>{t("eval.overallPerformance")}</Label>
                <Select value={selected} onValueChange={setSelected}>
                  <SelectTrigger><SelectValue placeholder={t("auth.selectRole")} /></SelectTrigger>
                  <SelectContent>
                    {students.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.profiles ? `${s.profiles.first_name_ar || ""} ${s.profiles.last_name_ar || ""}` : "—"}
                        {evaluatedIds.has(s.id) ? " ✓" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedStudent && (
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="font-bold text-foreground">
                    {selectedStudent.profiles?.first_name_ar} {selectedStudent.profiles?.last_name_ar}
                  </p>
                  <p className="text-xs text-muted">
                    {selectedStudent.universities?.name_ar} • {selectedStudent.specializations?.name_ar || "—"}
                  </p>
                </div>
              )}

              <div className="space-y-4">
                {CRITERIA.map((c) => (
                  <div key={c}>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <Label>{t(`eval.${c}`)}</Label>
                      <span className="text-xs font-bold text-primary">{ratings[c] ?? 0}/5</span>
                    </div>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setRatings((r) => ({ ...r, [c]: v }))}
                          className={`h-9 flex-1 rounded-lg border text-sm font-bold transition ${
                            (ratings[c] ?? 0) >= v
                              ? "border-primary bg-primary text-white"
                              : "border-slate-200 bg-white text-muted hover:border-primary/50"
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {selectedStudent && (
                <div className="rounded-lg bg-primary-50 px-3 py-2 text-center text-sm font-bold text-primary">
                  {t("eval.finalScore")}: {liveScore.toFixed(1)}/20
                </div>
              )}

              <div className="space-y-1.5">
                <Label>{t("eval.comments")}</Label>
                <Textarea rows={3} placeholder="..." value={comments} onChange={(e) => setComments(e.target.value)} />
              </div>

              <Button className="w-full" onClick={submit} loading={submitEval.isPending} disabled={!selected}>
                <Send />
                {t("eval.submit")}
              </Button>
            </div>
          </div>

          <aside className="space-y-3">
            <h2 className="text-sm font-bold text-muted">{t("admin.recentActivity")}</h2>
            {(allEvals || [])
              .filter((e) => e.teacher_id === uid)
              .slice(0, 6)
              .map((e) => {
                const st = e.students as any;
                return (
                  <div key={e.id} className="card-base p-4">
                    <p className="text-sm font-bold text-foreground">
                      {st?.profiles ? `${st.profiles.first_name_ar || ""} ${st.profiles.last_name_ar || ""}` : "—"}
                    </p>
                    <p className="text-xs text-muted">{t("eval.finalScore")}: {e.final_score != null ? `${Number(e.final_score <= 5 ? e.final_score * 4 : e.final_score).toFixed(1)}/20` : `${e.overall_performance}/5`}</p>
                  </div>
                );
              })}
          </aside>
        </div>
      )}
    </div>
  );
}