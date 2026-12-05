import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CheckCircle2, Save, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { FileUpload } from "@/components/shared/file-upload";
import { useAuth } from "@/hooks/use-auth";
import { useTeacherProfile } from "@/hooks/use-teacher";
import { useUpdateProfileInfo } from "@/hooks/use-student";
import { useSpecializations, useUniversities } from "@/hooks/use-catalog";

export default function TeacherProfile() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const uid = profile?.id;
  const { data: teacher, isLoading } = useTeacherProfile(uid);
  const updateProfile = useUpdateProfileInfo();

  const [firstAr, setFirstAr] = useState("");
  const [lastAr, setLastAr] = useState("");
  const [firstLat, setFirstLat] = useState("");
  const [lastLat, setLastLat] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [university, setUniversity] = useState("");
  const [spec, setSpec] = useState("");
  const [cardNumber, setCardNumber] = useState("");

  useEffect(() => {
    if (!teacher) return;
    setFirstAr(profile?.first_name_ar || "");
    setLastAr(profile?.last_name_ar || "");
    setFirstLat(profile?.first_name_lat || "");
    setLastLat(profile?.last_name_lat || "");
    setPhone(profile?.phone || "");
    setBio(profile?.bio || "");
    setUniversity(teacher.university_id || "");
    setSpec(teacher.specialization_id || "");
    setCardNumber(teacher.professional_card_number || "");
  }, [teacher, profile]);

  const { data: universities } = useUniversities();
  const { data: specs } = useSpecializations();

  const pending = teacher?.status === "pending";
  const active = teacher?.status === "active";
  const rejected = teacher?.status === "rejected";

  const save = () => {
    updateProfile.mutate(
      { first_name_ar: firstAr, last_name_ar: lastAr, first_name_lat: firstLat, last_name_lat: lastLat, phone, bio },
      { onSuccess: () => toast.success(t("profile.updateSaved")), onError: (e) => toast.error(e.message) }
    );
  };

  if (isLoading) return <LoadingScreen />;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("common.profile")}</h1>
        <Button onClick={save} loading={updateProfile.isPending}>
          <Save />
          {t("common.save")}
        </Button>
      </div>

      <div className="card-base flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16">
            {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={firstAr} /> : null}
            <AvatarFallback>{`${firstAr.charAt(0) || ""}${lastAr.charAt(0) || ""}`}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-extrabold text-foreground">{firstAr} {lastAr}</p>
            <p className="text-sm text-muted">{profile?.email}</p>
            <div className="mt-1"><StatusBadge kind="profile" status={profile?.status || "active"} /></div>
          </div>
        </div>

        {pending && (
          <Badge variant="warning" className="gap-1 py-1">
            <CheckCircle2 />
            {t("auth.teacherPendingTitle")}
          </Badge>
        )}
        {rejected && (
          <Badge variant="danger" className="gap-1 py-1">
            <XCircle />
            {t("auth.teacherRejectedTitle")}: {teacher?.rejection_reason || ""}
          </Badge>
        )}
      </div>

      <div className="card-base space-y-4 p-6">
        <h2 className="text-base font-bold text-foreground">{t("profile.personalInfo")}</h2>
        <FileUpload
          bucket="avatars"
          folder="avatars"
          accept="image/*"
          maxSizeMb={2}
          label={t("profile.changeAvatar")}
          value={null}
          onUploaded={(f) => f && updateProfile.mutate({ avatar_url: f.url }, { onSuccess: () => toast.success(t("profile.updateSaved")) })}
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
          <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>
      </div>

      <div className="card-base space-y-4 p-6">
        <h2 className="text-base font-bold text-foreground">{t("profile.academicInfo")}</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t("auth.university")}</Label>
            <Select value={university} onValueChange={setUniversity} disabled={!active}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {universities?.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name_ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("auth.specialization")}</Label>
            <Select value={spec} onValueChange={setSpec} disabled={!active}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {specs?.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name_ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("auth.professionalId")}</Label>
            <Input dir="ltr" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} readOnly />
          </div>
          {teacher?.verification_doc_url && (
            <div className="space-y-1.5">
              <Label>{t("auth.verificationDoc")}</Label>
              <FileUpload
                bucket="teacher-verification"
                folder="verification"
                value={{ path: teacher.verification_doc_url, name: t("auth.verificationDoc"), url: teacher.verification_doc_url, mime: "application/pdf" }}
                onUploaded={() => undefined}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}