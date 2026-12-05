import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { GraduationCap, Presentation, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Logo } from "@/components/shared/logo";
import { useAuth } from "@/hooks/use-auth";
import { useAcademicLevels, useFaculties, useSpecializations, useUniversities } from "@/hooks/use-catalog";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type RoleChoice = "student" | "teacher";

export default function Register() {
  const { t } = useTranslation();
  const { signUp, session, profile } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<RoleChoice>("student");
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [createdTeacher, setCreatedTeacher] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [firstAr, setFirstAr] = useState("");
  const [lastAr, setLastAr] = useState("");
  const [firstLat, setFirstLat] = useState("");
  const [lastLat, setLastLat] = useState("");
  const [phone, setPhone] = useState("");

  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [level, setLevel] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [cardNumber, setCardNumber] = useState("");

  const { data: universities } = useUniversities();
  const { data: faculties, isLoading: facultiesLoading } = useFaculties(university);
  const { data: specializations, isLoading: specsLoading } = useSpecializations(faculty);
  const { data: levels } = useAcademicLevels();

  useEffect(() => {
    setFaculty("");
    setSpecialization("");
  }, [university]);

  useEffect(() => {
    setSpecialization("");
  }, [faculty]);

  useEffect(() => {
    if (session && profile) navigate(`/${profile.role}`, { replace: true });
  }, [session, profile, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast.error(t("auth.passwordTooShort"));
    if (password !== confirm) return toast.error(t("auth.passwordMismatch"));
    setLoading(true);

    const data: Record<string, string> = {
      first_name_ar: firstAr,
      last_name_ar: lastAr,
      first_name_lat: firstLat,
      last_name_lat: lastLat,
      phone,
    };

    const { error } = await signUp(email.trim(), password, role, data);
    if (error) {
      setLoading(false);
      if (error.includes("already") || error.includes("exists")) return toast.error(t("auth.emailInUse"));
      return toast.error(error);
    }

    if (role === "student") {
      const { error: rpcErr } = await supabase.rpc("create_student_profile", {
        p_university_id: university || null,
        p_faculty_id: faculty || null,
        p_specialization_id: specialization || null,
        p_academic_level: level || null,
        p_registration_number: regNumber || null,
      });
      setLoading(false);
      if (rpcErr) return toast.error(rpcErr.message);
      toast.success(t("auth.signupSuccess"));
      navigate("/login");
    } else {
      const { error: rpcErr } = await supabase.rpc("create_teacher_profile", {
        p_university_id: university || null,
        p_specialization_id: specialization || null,
        p_professional_card_number: cardNumber || null,
      });
      setLoading(false);
      setCreatedTeacher(true);
      if (rpcErr) toast.error(rpcErr.message);
    }
  };

  if (createdTeacher) {
    return (
      <div className="flex min-h-[85vh] items-center justify-center bg-gradient-to-b from-primary-50/60 to-white px-4 py-12">
        <div className="card-base w-full max-w-md p-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-warning-light text-warning">
            <Presentation className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-extrabold text-foreground">{t("auth.teacherPendingTitle")}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{t("auth.teacherPendingMessage")}</p>
          <Button asChild className="mt-6 w-full">
            <Link to="/login">{t("auth.loginBtn")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const roles: { value: RoleChoice; label: string; icon: typeof GraduationCap; desc: string }[] = [
    { value: "student", label: t("auth.studentRole"), icon: GraduationCap, desc: t("auth.studentRoleDesc") },
    { value: "teacher", label: t("auth.teacherRole"), icon: Presentation, desc: t("about.target2") },
  ];

  return (
    <div className="flex min-h-[85vh] justify-center bg-gradient-to-b from-primary-50/60 to-white px-4 py-12">
      <div className="w-full max-w-xl">
        <div className="card-base p-8">
          <div className="mb-8 flex flex-col items-center text-center">
            <Logo size={52} withTagline />
            <h1 className="mt-5 text-2xl font-extrabold text-foreground">{t("auth.registerTitle")}</h1>
            <p className="mt-1.5 text-sm text-muted">{t("auth.registerSubtitle")}</p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3">
            {roles.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-xl border-2 p-4 text-start transition-all",
                  role === r.value
                    ? "border-primary bg-primary-50/60 shadow-card"
                    : "border-slate-100 bg-white hover:border-primary/30"
                )}
              >
                <r.icon className={cn("h-5 w-5", role === r.value ? "text-primary" : "text-muted")} />
                <span className="text-sm font-bold text-foreground">{r.label}</span>
                <span className="text-xs text-muted">{r.desc}</span>
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {step === 1 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("auth.firstNameAr")}</Label>
                    <Input value={firstAr} onChange={(e) => setFirstAr(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.lastNameAr")}</Label>
                    <Input value={lastAr} onChange={(e) => setLastAr(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.firstNameLat")}</Label>
                    <Input dir="ltr" value={firstLat} onChange={(e) => setFirstLat(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.lastNameLat")}</Label>
                    <Input dir="ltr" value={lastLat} onChange={(e) => setLastLat(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("auth.email")}</Label>
                    <Input dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.phone")}</Label>
                    <Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>{t("auth.password")}</Label>
                    <Input dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.confirmPassword")}</Label>
                    <Input dir="ltr" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
                  </div>
                </div>
                {role === "student" && (
                  <p className="rounded-lg bg-info-light/50 px-3 py-2 text-xs text-info">
                    {t("auth.companyNote")}
                  </p>
                )}
                <Button type="button" className="w-full" size="lg" onClick={() => setStep(2)}>
                  {t("common.next")} ←
                </Button>
              </>
            )}

            {step === 2 && (
              <>
                {role === "student" ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>{t("auth.university")} *</Label>
                        <Select value={university} onValueChange={setUniversity}>
                          <SelectTrigger><SelectValue placeholder={t("auth.university")} /></SelectTrigger>
                          <SelectContent>
                            {universities?.map((u) => (
                              <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("auth.faculty")}</Label>
                        <Select value={faculty} onValueChange={setFaculty} disabled={!university || facultiesLoading}>
                          <SelectTrigger><SelectValue placeholder={t("auth.faculty")} /></SelectTrigger>
                          <SelectContent>
                            {faculties?.map((f) => (
                              <SelectItem key={f.id} value={f.id}>{f.name_ar}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>{t("auth.specialization")}</Label>
                        <Select value={specialization} onValueChange={setSpecialization} disabled={!faculty || specsLoading}>
                          <SelectTrigger><SelectValue placeholder={t("auth.specialization")} /></SelectTrigger>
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
                          <SelectTrigger><SelectValue placeholder={t("auth.academicLevel")} /></SelectTrigger>
                          <SelectContent>
                            {levels?.map((l) => (
                              <SelectItem key={l.code} value={l.code}>{l.label_ar}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("auth.regNumber")}</Label>
                      <Input dir="ltr" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>{t("auth.university")} *</Label>
                        <Select value={university} onValueChange={setUniversity}>
                          <SelectTrigger><SelectValue placeholder={t("auth.university")} /></SelectTrigger>
                          <SelectContent>
                            {universities?.map((u) => (
                              <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>{t("auth.specialization")}</Label>
                        <Select value={specialization} onValueChange={setSpecialization} disabled={specsLoading}>
                          <SelectTrigger><SelectValue placeholder={t("auth.specialization")} /></SelectTrigger>
                          <SelectContent>
                            {specializations?.map((s) => (
                              <SelectItem key={s.id} value={s.id}>{s.name_ar}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>
                        {t("auth.professionalId")} <span className="ms-0.5 text-danger">*</span>
                      </Label>
                      <Input dir="ltr" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} required />
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}>
                    {t("common.back")}
                  </Button>
                  <Button type="submit" loading={loading}>
                    <UserPlus />
                    {t("auth.registerBtn")}
                  </Button>
                </div>
              </>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {t("auth.haveAccount")}{" "}
            <Link to="/login" className="font-bold text-primary hover:underline">
              {t("auth.loginBtn")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}