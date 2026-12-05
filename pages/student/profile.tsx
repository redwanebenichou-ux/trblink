import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Save, X, Award, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { FileUpload, type UploadedFile } from "@/components/shared/file-upload";
import { useAuth } from "@/hooks/use-auth";
import {
  useMyEvaluations,
  useStudentCertificates,
  useStudentProfile,
  useUpdateProfileInfo,
  useUpdateStudentProfile,
} from "@/hooks/use-student";
import { useAcademicLevels, useFaculties, useSpecializations, useUniversities } from "@/hooks/use-catalog";
import { SKILLS_SUGGESTIONS } from "@/lib/constants";

export default function StudentProfile() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const uid = profile?.id;
  const { data: student, isLoading } = useStudentProfile(uid);
  const { data: certificates } = useStudentCertificates(uid);
  const { data: evaluations } = useMyEvaluations(uid);
  const updateProfile = useUpdateProfileInfo();
  const updateStudent = useUpdateStudentProfile();

  const [firstAr, setFirstAr] = useState("");
  const [lastAr, setLastAr] = useState("");
  const [firstLat, setFirstLat] = useState("");
  const [lastLat, setLastLat] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [spec, setSpec] = useState("");
  const [level, setLevel] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [gpa, setGpa] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [cv, setCv] = useState<UploadedFile | null>(null);

  useEffect(() => {
    if (!student) return;
    setFirstAr(profile?.first_name_ar || "");
    setLastAr(profile?.last_name_ar || "");
    setFirstLat(profile?.first_name_lat || "");
    setLastLat(profile?.last_name_lat || "");
    setPhone(profile?.phone || "");
    setBio(student.bio || "");
    setUniversity(student.university_id || "");
    setFaculty(student.faculty_id || "");
    setSpec(student.specialization_id || "");
    setLevel(student.academic_level || "");
    setRegNumber(student.registration_number || "");
    setGpa(student.gpa != null ? String(student.gpa) : "");
    setSkills(student.skills || []);
    if (student.cv_url) setCv({ path: student.cv_url, name: "CV.pdf", url: student.cv_url, mime: "application/pdf" });
  }, [student, profile]);

  const { data: universities } = useUniversities();
  const { data: faculties } = useFaculties(university);
  const { data: specializations } = useSpecializations(faculty);
  const { data: levels } = useAcademicLevels();

  const save = () => {
    updateProfile.mutate(
      { first_name_ar: firstAr, last_name_ar: lastAr, first_name_lat: firstLat, last_name_lat: lastLat, phone, bio },
      {
        onSuccess: () => toast.success(t("profile.updateSaved")),
        onError: (e) => toast.error(e.message),
      }
    );
    updateStudent.mutate(
      {
        university_id: university || undefined,
        faculty_id: faculty || undefined,
        specialization_id: spec || undefined,
        academic_level: level || undefined,
        registration_number: regNumber || undefined,
        gpa: gpa ? Number(gpa) : undefined,
        skills,
      },
      {
        onSuccess: () => toast.success(t("profile.updateSaved")),
        onError: (e) => toast.error(e.message),
      }
    );
    if (cv?.url && cv.url !== student?.cv_url) {
      updateStudent.mutate({ cv_url: cv.url });
    }
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !skills.includes(s)) setSkills((k) => [...k, s]);
    setNewSkill("");
  };

  if (isLoading) return <LoadingScreen />;

  const completion = Math.min(100, 25 + (Boolean(firstAr && lastAr) ? 15 : 0) + (university ? 15 : 0) + (spec ? 15 : 0) + (skills.length > 0 ? 15 : 0) + (cv ? 15 : 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("common.profile")}</h1>
        <Button onClick={save} loading={updateProfile.isPending || updateStudent.isPending}>
          <Save />
          {t("common.save")}
        </Button>
      </div>

      <div className="card-base flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={firstAr} /> : null}
            <AvatarFallback className="text-lg">{`${firstAr.charAt(0) || ""}${lastAr.charAt(0) || ""}`}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-extrabold text-foreground">
              {firstAr} {lastAr}
            </p>
            <p className="text-sm text-muted">{profile?.email}</p>
            <StatusBadge kind="profile" status={profile?.status || "active"} />
          </div>
        </div>
        <div className="w-full max-w-xs">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">{t("profile.completion")}</span>
            <span className="font-bold text-primary">{completion}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted-background">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completion}%` }} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-base space-y-4 p-6">
          <h2 className="text-base font-bold text-foreground">{t("profile.personalInfo")}</h2>
          <FileUpload
            bucket="avatars"
            folder="avatars"
            accept="image/*"
            maxSizeMb={2}
            label={t("profile.changeAvatar")}
            value={null}
            onUploaded={(f) => {
              if (f) updateProfile.mutate({ avatar_url: f.url }, { onSuccess: () => toast.success(t("profile.updateSaved")) });
            }}
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("auth.firstNameAr")}</Label>
              <Input value={firstAr} onChange={(e) => setFirstAr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.lastNameAr")}</Label>
              <Input value={lastAr} onChange={(e) => setLastAr(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.firstNameLat")}</Label>
              <Input dir="ltr" value={firstLat} onChange={(e) => setFirstLat(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.lastNameLat")}</Label>
              <Input dir="ltr" value={lastLat} onChange={(e) => setLastLat(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.phone")}</Label>
              <Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("profile.bio")}</Label>
            <textarea
              rows={3}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>
        </div>

        <div className="card-base space-y-4 p-6">
          <h2 className="text-base font-bold text-foreground">{t("profile.academicInfo")}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("auth.university")}</Label>
              <Select value={university} onValueChange={setUniversity}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {universities?.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.faculty")}</Label>
              <Select value={faculty} onValueChange={setFaculty}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {faculties?.map((f) => (
                    <SelectItem key={f.id} value={f.id}>{f.name_ar}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.specialization")}</Label>
              <Select value={spec} onValueChange={setSpec}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {specializations?.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name_ar}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.academicLevel")}</Label>
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {levels?.map((l) => (
                    <SelectItem key={l.code} value={l.code}>{l.label_ar}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("auth.regNumber")}</Label>
              <Input dir="ltr" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("profile.gpa")}</Label>
              <Input dir="ltr" type="number" step="0.01" min="0" max="4" value={gpa} onChange={(e) => setGpa(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t("profile.skills")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <Badge key={s} variant="default" className="gap-1 pe-1">
                  {s}
                  <button onClick={() => setSkills((k) => k.filter((x) => x !== s))} className="rounded-full p-0.5 hover:bg-danger-light hover:text-danger" aria-label={t("common.close")}>
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder={t("profile.addSkill")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
              <Button variant="outline" size="icon" onClick={addSkill}>
                <Plus />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {SKILLS_SUGGESTIONS.filter((s) => !skills.includes(s)).slice(0, 8).map((s) => (
                <button key={s} onClick={() => setSkills((k) => [...k, s])} className="text-xs text-muted hover:text-primary" type="button">
                  + {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t("profile.cv")}</Label>
            <FileUpload bucket="cvs" folder="cvs" label={t("profile.uploadCv")} value={cv} onUploaded={(f) => setCv(f)} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-base p-6">
          <h2 className="mb-4 text-base font-bold text-foreground">{t("profile.certificates")}</h2>
          {certificates?.length ? (
            <div className="space-y-2">
              {certificates.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 text-success" />
                    <div>
                      <p className="text-sm font-bold text-foreground">{c.title}</p>
                      <p className="text-xs text-muted">{c.certificate_number}</p>
                    </div>
                  </div>
                  <a href={`/certificates/${c.id}`} target="_blank" rel="noreferrer">
                    <Button variant="ghost" size="sm">
                      <FileText />
                      {t("common.view")}
                    </Button>
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title={t("profile.noCertificates")} />
          )}
        </div>

        <div className="card-base p-6">
          <h2 className="mb-4 text-base font-bold text-foreground">{t("eval.title")}</h2>
          {evaluations?.length ? (
            <div className="space-y-2">
              {evaluations.map((e) => (
                <div key={e.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-foreground">
                      {e.final_score != null ? `${Number(e.final_score <= 5 ? e.final_score * 4 : e.final_score).toFixed(1)}/20` : `${e.overall_performance}/5`}
                    </p>
                    <Badge variant="info">{t("eval.overallPerformance")}</Badge>
                  </div>
                  {e.comments && <p className="mt-1 text-xs text-muted">{e.comments}</p>}
                  <div className="mt-2 flex gap-1">
                    {Object.entries({
                      attendance: e.attendance,
                      professionalism: e.professionalism,
                      technicalSkills: e.technical_skills,
                      communication: e.communication,
                      teamwork: e.teamwork,
                    }).map(([k, v]) => (
                      <span key={k} className="rounded bg-muted-background px-1.5 py-0.5 text-[10px] font-bold text-muted">
                        {t(`eval.${k}`)}: {v}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title={t("dash.noData")} />
          )}
        </div>
      </div>
    </div>
  );
}