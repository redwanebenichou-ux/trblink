import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Award, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { useCertificates, useIssueCertificate, useStudents } from "@/hooks/use-admin";
import { formatDate } from "@/lib/utils";

export default function AdminCertificates() {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = useCertificates();
  const { data: students } = useStudents();
  const issue = useIssueCertificate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [type, setType] = useState("workshop");
  const [title, setTitle] = useState("");
  const [issuerName, setIssuerName] = useState("");
  const [instructorName, setInstructorName] = useState("");

  const rows = (data || []).filter((c) => {
    if (!q) return true;
    return c.certificate_number.toLowerCase().includes(q.toLowerCase()) ||
      (c.title || "").toLowerCase().includes(q.toLowerCase()) ||
      `${c.students?.profiles?.first_name_ar || ""} ${c.students?.profiles?.last_name_ar || ""}`.includes(q);
  });

  const submit = () => {
    if (!studentId || !title.trim()) return toast.error(t("form.requiredField"));
    issue.mutate(
      { student_id: studentId, type, title, issuer_name: issuerName || "TRBlink", instructor_name: instructorName || undefined },
      {
        onSuccess: () => {
          toast.success(t("common.savedSuccessfully"));
          setOpen(false);
          setStudentId("");
          setTitle("");
          setIssuerName("");
          setInstructorName("");
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.certificates")}</h1>
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-xs">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus /> {t("admin.createCertificate")}
          </Button>
        </div>
      </div>

      {rows.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((c) => (
            <div key={c.id} className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                  <Award className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">
                    {c.students?.profiles ? `${c.students.profiles.first_name_ar || ""} ${c.students.profiles.last_name_ar || ""}` : "—"}
                  </p>
                  <p className="truncate text-xs text-muted">{c.title}</p>
                  <p className="text-xs text-muted" dir="ltr">
                    {c.certificate_number} • {formatDate(c.issue_date, i18n.language)}
                  </p>
                </div>
              </div>
              <StatusBadge kind="application" status="accepted" />
            </div>
          ))}
        </div>
      ) : (
        <div className="card-base p-10 text-center text-muted">{t("common.noData")}</div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.createCertificate")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.issuedTo")} *</Label>
              <Select value={studentId} onValueChange={setStudentId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {students?.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.profiles ? `${s.profiles.first_name_ar || ""} ${s.profiles.last_name_ar || ""}` : "—"} {s.registration_number ? `(${s.registration_number})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("cert.typeWorkshop")}</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="workshop">{t("cert.typeWorkshop")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("workshop.titleAr")} *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t("cert.issuedBy")}</Label>
                <Input value={issuerName} onChange={(e) => setIssuerName(e.target.value)} placeholder="TRBlink" />
              </div>
              <div className="space-y-1.5">
                <Label>{t("cert.issuedBy")} (instructor)</Label>
                <Input value={instructorName} onChange={(e) => setInstructorName(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
              <Button onClick={submit} loading={issue.isPending}><Award /> {t("admin.createCertificate")}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}