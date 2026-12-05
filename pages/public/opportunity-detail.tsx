import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCheck,
  Clock,
  FileText,
  Heart,
  MapPin,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TypeBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/empty-state";
import { FileUpload, type UploadedFile } from "@/components/shared/file-upload";
import { useAuth } from "@/hooks/use-auth";
import {
  bumpViews,
  useOpportunity,
  useSaveOpportunity,
} from "@/hooks/use-opportunities";
import { useMyApplicationFor, useSubmitApplication } from "@/hooks/use-applications";
import { formatDate, timeAgo } from "@/lib/utils";

export default function OpportunityDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { session, profile } = useAuth();

  const { data: opp, isLoading, isError, refetch } = useOpportunity(id);
  const { data: myApp } = useMyApplicationFor(id || "");
  const saveMutation = useSaveOpportunity(id || "");
  const submitMutation = useSubmitApplication();

  const [openApply, setOpenApply] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [documents, setDocuments] = useState<Record<string, UploadedFile | null>>({});

  useEffect(() => {
    if (id) bumpViews(id);
  }, [id]);

  if (isLoading) {
    return (
      <div className="container-page py-16">
        <div className="mx-auto h-6 w-64 animate-pulse rounded bg-slate-100" />
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="col-span-2 h-96 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (isError || !opp) {
    return (
      <div className="container-page py-16">
        <ErrorState message={t("opp.notFound")} onRetry={() => void refetch()} />
      </div>
    );
  }

  const title = fr ? opp.title_fr || opp.title_ar : opp.title_ar;
  const description = fr ? opp.description_fr || opp.description || "" : opp.description || "";
  const company = opp.companies;
  const spec = opp.specializations;

  const alreadyApplied = !!myApp;
  const canApply = !!session && profile?.role === "student" && !alreadyApplied && opp.status === "active";

  const toggleSave = () => {
    if (!session) {
      toast.info(t("nav.login"));
      return;
    }
    saveMutation.mutate(!opp.is_saved, {
      onSuccess: () => toast.success(opp.is_saved ? t("opp.save") : t("opp.saved")),
    });
  };

  const submit = () => {
    if (!id) return;
    submitMutation.mutate(
      {
        opportunityId: id,
        coverLetter,
        documents: Object.values(documents)
          .filter((d): d is UploadedFile => !!d)
          .map((d) => ({
            doc_type: "cv",
            file_name: d.name,
            file_url: d.url,
            mime_type: d.mime,
          })),
      },
      {
        onSuccess: () => {
          setOpenApply(false);
          toast.success(t("opp.applySuccess"));
          void refetch();
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  return (
    <div className="container-page py-10">
      <Link to="/opportunities" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-primary">
        <ArrowLeft className="rtl-flip" />
        {t("nav.opportunities")}
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card-base p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-primary-50 text-primary">
                  {company?.logo_url ? (
                    <img src={company.logo_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Building2 className="h-7 w-7" />
                  )}
                </div>
                <div>
                  <TypeBadge type={opp.type} />
                  <h1 className="mt-1 text-2xl font-extrabold leading-tight text-foreground">{title}</h1>
                  <p className="mt-1 text-sm font-medium text-muted">
                    {company?.company_name} • {timeAgo(opp.published_at, i18n.language)}
                  </p>
                </div>
              </div>
              {session && profile?.role === "student" && (
                <Button variant="outline" size="sm" onClick={toggleSave}>
                  <Heart className={opp.is_saved ? "fill-danger text-danger" : ""} />
                  {opp.is_saved ? t("opp.savedBtn") : t("opp.saveBtn")}
                </Button>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-4 border-t border-slate-50 pt-5 text-sm">
              <div className="flex items-center gap-1.5 text-muted">
                <MapPin className="h-4 w-4 text-primary" />
                {opp.remote ? t("opp.remote") : opp.location || opp.wilaya || "—"}
              </div>
              <div className="flex items-center gap-1.5 text-muted">
                <Clock className="h-4 w-4 text-primary" />
                {opp.type === "internship"
                  ? opp.duration_months
                    ? t("opp.durationMonths", { count: opp.duration_months })
                    : "—"
                  : t("opp.job")}
              </div>
              <div className="flex items-center gap-1.5 text-muted">
                <CalendarClock className="h-4 w-4 text-primary" />
                {opp.start_date ? formatDate(opp.start_date, i18n.language) : t("opp.published")}
              </div>
              <div className="flex items-center gap-1.5 text-muted">
                <FileText className="h-4 w-4 text-primary" />
                {t("opp.applicationsCount", { count: 0 })}
              </div>
            </div>

            {opp.status !== "active" && (
              <div className="mt-5">
                <Badge variant={opp.status === "filled" ? "info" : "muted"}>
                  {fr ? "" : opp.status === "filled" ? t("opp.filled") : t("opp.closed")}
                </Badge>
              </div>
            )}
          </div>

          {description && (
            <div className="card-base p-6">
              <h2 className="mb-3 text-lg font-bold text-foreground">{t("opp.programContent")}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{description}</p>
              {opp.program_pdf_url && (
                <a href={opp.program_pdf_url} target="_blank" rel="noreferrer">
                  <Button variant="outline" size="sm" className="mt-4">
                    <FileText />
                    {t("opp.programPdf")}
                  </Button>
                </a>
              )}
            </div>
          )}

          {(!!opp.required_skills?.length || !!opp.required_documents?.length) && (
            <div className="grid gap-6 sm:grid-cols-2">
              {!!opp.required_skills?.length && (
                <div className="card-base p-6">
                  <h2 className="mb-3 text-lg font-bold text-foreground">{t("opp.requiredSkills")}</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {opp.required_skills.map((s) => (
                      <Badge key={s} variant="outline">{s}</Badge>
                    ))}
                  </div>
                </div>
              )}
              {!!opp.required_documents?.length && (
                <div className="card-base p-6">
                  <h2 className="mb-3 text-lg font-bold text-foreground">{t("opp.requiredDocuments")}</h2>
                  <ul className="space-y-2 text-sm text-muted">
                    {opp.required_documents.map((d) => (
                      <li key={d} className="flex items-center gap-2">
                        <CheckCheck className="h-4 w-4 text-success" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {company && (
            <div className="card-base p-6">
              <h2 className="mb-3 text-lg font-bold text-foreground">{t("opp.aboutCompany")}</h2>
              <p className="text-sm leading-relaxed text-muted">
                {company.description || company.address || "—"}
              </p>
              {company.website && (
                <a href={company.website} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-bold text-primary hover:underline">
                  {company.website}
                </a>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card-base sticky top-24 p-6">
            <h2 className="mb-1 text-sm font-bold text-muted">{t("opp.datesAndDuration")}</h2>
            <div className="space-y-2 text-sm">
              <p className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted">{t("opp.startDate")}</span>
                <span className="font-semibold">{formatDate(opp.start_date || opp.published_at, i18n.language)}</span>
              </p>
              <p className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted">{t("opp.endDate")}</span>
                <span className="font-semibold">{opp.end_date ? formatDate(opp.end_date, i18n.language) : "—"}</span>
              </p>
              <p className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted">{t("opp.location")}</span>
                <span className="font-semibold">{opp.remote ? t("opp.remote") : opp.wilaya || "—"}</span>
              </p>
              {spec && (
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-muted">{t("opp.specialization")}</span>
                  <span className="font-semibold">{fr ? spec.name_fr || spec.name_ar : spec.name_ar}</span>
                </p>
              )}
              {opp.academic_level && (
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-muted">{t("opp.academicLevel")}</span>
                  <span className="font-semibold">
                    {fr ? opp.academic_levels?.label_fr : opp.academic_levels?.label_ar}
                  </span>
                </p>
              )}
            </div>

            <div className="mt-5 border-t border-slate-50 pt-5">
              {alreadyApplied ? (
                <div className="space-y-2">
                  <Badge variant="info" className="w-full justify-center py-1.5">
                    <CheckCheck />
                    {t("opp.alreadyApplied")}
                  </Badge>
                  <Button asChild variant="outline" className="w-full">
                    <Link to="/student/applications">{t("nav.applications")}</Link>
                  </Button>
                </div>
              ) : canApply ? (
                <Button className="w-full" size="lg" onClick={() => setOpenApply(true)}>
                  <Send />
                  {t("opp.applyBtn")}
                </Button>
              ) : (
                <Button className="w-full" size="lg" asChild>
                  <Link to={session ? `/${profile?.role}` : "/login"}>
                    {session ? t("nav.dashboard") : t("nav.login")}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={openApply} onOpenChange={setOpenApply}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("opp.applyBtn")}</DialogTitle>
            <DialogDescription>{title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("opp.coverLetter")}</Label>
              <textarea
                rows={4}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder={t("opp.coverLetterPlaceholder")}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{t("opp.documents")}</Label>
              <p className="text-xs text-muted">{t("opp.uploadHint")}</p>
              <FileUpload
                bucket="cvs"
                folder="applications"
                label={t("profile.uploadCv")}
                value={documents["cv"]}
                onUploaded={(f) => setDocuments((d) => ({ ...d, cv: f }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenApply(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={submit} loading={submitMutation.isPending}>
              <Send />
              {t("opp.applyNow")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}