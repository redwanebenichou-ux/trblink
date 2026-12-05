import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUpload, type UploadedFile } from "@/components/shared/file-upload";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { StatusBadge } from "@/components/shared/status-badge";
import { supabase } from "@/lib/supabase";
import { useOpportunity } from "@/hooks/use-opportunities";
import { useAcademicLevels, useSpecializations, useUniversities } from "@/hooks/use-catalog";
import { DOCUMENT_TYPES, OPPORTUNITY_TYPES, WILAYAS } from "@/lib/constants";

export default function CompanyOpportunityForm() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const navigate = useNavigate();
  const editing = !!id;

  const { data: opp, isLoading } = useOpportunity(id);
  const { data: specializations } = useSpecializations();
  const { data: universities } = useUniversities();
  const { data: levels } = useAcademicLevels();

  const [saving, setSaving] = useState(false);
  const [type, setType] = useState("internship");
  const [titleAr, setTitleAr] = useState("");
  const [titleFr, setTitleFr] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionFr, setDescriptionFr] = useState("");
  const [spec, setSpec] = useState("");
  const [university, setUniversity] = useState("");
  const [level, setLevel] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [location, setLocation] = useState("");
  const [remote, setRemote] = useState(false);
  const [duration, setDuration] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [documents, setDocuments] = useState<string[]>([]);
  const [status, setStatus] = useState("draft");
  const [programPdf, setProgramPdf] = useState<UploadedFile | null>(null);

  useEffect(() => {
    if (!opp) return;
    setType(opp.type);
    setTitleAr(opp.title_ar || "");
    setTitleFr(opp.title_fr || "");
    setDescription(opp.description || "");
    setDescriptionFr(opp.description_fr || "");
    setSpec(opp.specialization_id || "");
    setUniversity(opp.university_id || "");
    setLevel(opp.academic_level || "");
    setWilaya(opp.wilaya || "");
    setLocation(opp.location || "");
    setRemote(opp.remote);
    setDuration(opp.duration_months ? String(opp.duration_months) : "");
    setStartDate(opp.start_date ? opp.start_date.slice(0, 10) : "");
    setEndDate(opp.end_date ? opp.end_date.slice(0, 10) : "");
    setSkills(opp.required_skills || []);
    setDocuments(opp.required_documents || []);
    setStatus(opp.status);
    if (opp.program_pdf_url) setProgramPdf({ path: opp.program_pdf_url, name: "programme.pdf", url: opp.program_pdf_url, mime: "application/pdf" });
  }, [opp]);

  const typeOptions = useMemo(
    () => OPPORTUNITY_TYPES.map((o) => ({ value: o.value, label: fr ? o.labelFr : o.labelAr })),
    [fr]
  );

  const submit = async () => {
    if (!titleAr.trim()) return toast.error(t("form.requiredField"));
    setSaving(true);

    const nextStatus =
      status === "active" || status === "closed" || status === "filled" ? status : "pending";

    const payload: Record<string, unknown> = {
      company_id: (await supabase.auth.getUser()).data.user?.id,
      type,
      title_ar: titleAr.trim(),
      title_fr: titleFr.trim() || null,
      description: description || null,
      description_fr: descriptionFr || null,
      specialization_id: spec || null,
      university_id: university || null,
      academic_level: level || null,
      wilaya: wilaya || null,
      location: location || null,
      remote,
      duration_months: duration ? Number(duration) : null,
      start_date: startDate || null,
      end_date: endDate || null,
      required_skills: skills,
      required_documents: documents,
      program_pdf_url: programPdf?.url || null,
      status: nextStatus,
    };

    let error: { message: string } | null = null;
    if (editing && id) {
      const res = await supabase.from("opportunities").update(payload).eq("id", id);
      error = res.error as { message: string } | null;
    } else {
      const res = await supabase.from("opportunities").insert(payload);
      error = res.error as { message: string } | null;
    }
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(nextStatus === "pending" ? t("opp.submittedForReview") : t("common.savedSuccessfully"));
    navigate("/company/opportunities");
  };

  if (isLoading && editing) return <LoadingScreen />;

  const toggleDoc = (d: string) => setDocuments((docs) => (docs.includes(d) ? docs.filter((x) => x !== d) : [...docs, d]));

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
        {editing ? t("opp.editTitle", { defaultValue: t("nav.newOpportunity") }) : t("nav.newOpportunity")}
      </h1>

      <div className="card-base space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("opp.type")}</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {typeOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("common.status")}</Label>
            <div className="flex items-center gap-2">
              <StatusBadge kind="opportunity" status={status} />
            </div>
            <p className="text-xs text-muted">{t("opp.pendingNote")}</p>
          </div>
          <div className="space-y-1.5">
            <Label>{t("opp.titleAr", { defaultValue: t("workshop.titleAr") })}</Label>
            <Input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.titleFr")}</Label>
            <Input value={titleFr} onChange={(e) => setTitleFr(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.descriptionAr")}</Label>
            <Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.descriptionFr")}</Label>
            <Textarea rows={4} value={descriptionFr} onChange={(e) => setDescriptionFr(e.target.value)} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t("opp.specialization")}</Label>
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
            <Label>{t("opp.university")}</Label>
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
            <Label>{t("opp.academicLevel")}</Label>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {levels?.map((l) => (
                  <SelectItem key={l.code} value={l.code}>{fr ? l.label_fr : l.label_ar}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t("opp.wilaya")}</Label>
            <Select value={wilaya} onValueChange={setWilaya}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {WILAYAS.map((w) => (
                  <SelectItem key={w} value={w}>{w}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("opp.location")}</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          {type === "internship" && (
            <div className="space-y-1.5">
              <Label>{t("opp.durationMonths", { count: 0 })}</Label>
              <Input type="number" dir="ltr" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("opp.startDate")}</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("opp.endDate")}</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <Switch checked={remote} onCheckedChange={setRemote} />
            <span className="text-sm font-bold text-foreground">{t("opp.remoteOnly")}</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>{t("opp.requiredSkills")}</Label>
            <div className="flex gap-2">
              <Input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  const s = newSkill.trim();
                  if (s && !skills.includes(s)) setSkills((k) => [...k, s]);
                  setNewSkill("");
                }
              }} />
              <Button variant="outline" onClick={() => {
                const s = newSkill.trim();
                if (s && !skills.includes(s)) setSkills((k) => [...k, s]);
                setNewSkill("");
              }}>
                +
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <button key={s} onClick={() => setSkills((k) => k.filter((x) => x !== s))} className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary hover:bg-danger-light hover:text-danger">
                  {s} ✕
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t("opp.requiredDocuments")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {DOCUMENT_TYPES.map((d) => (
                <button
                  key={d.value}
                  onClick={() => toggleDoc(fr ? d.labelFr : d.labelAr)}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                    documents.includes(fr ? d.labelFr : d.labelAr)
                      ? "bg-primary text-white"
                      : "bg-muted-background text-muted hover:bg-primary-50 hover:text-primary"
                  }`}
                >
                  {fr ? d.labelFr : d.labelAr}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>{t("opp.programPdf")}</Label>
          <FileUpload bucket="opportunity-files" folder="programs" accept=".pdf" maxSizeMb={10} value={programPdf} onUploaded={setProgramPdf} />
        </div>

        <div className="flex items-center gap-2 border-t border-slate-50 pt-5">
          <Button onClick={submit} loading={saving}>
            <Save />
            {t("common.save")}
          </Button>
          <Button variant="outline" onClick={() => navigate("/company/opportunities")}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    </div>
  );
}