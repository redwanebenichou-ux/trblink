import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShieldCheck, ShieldX, Award } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { supabase } from "@/lib/supabase";
import type { Certificate } from "@/lib/database.types";
import { formatDate } from "@/lib/utils";

export default function CertificateVerify() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const [cert, setCert] = useState<(Certificate & { students: any }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from("certificates")
        .select("*, students(*, profiles(*), universities(*), specializations(*))")
        .eq("id", id)
        .maybeSingle();
      if (error || !data) setNotFound(true);
      else setCert(data as any);
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <div className="container-page py-24 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
      </div>
    );
  }

  if (notFound || !cert) {
    return (
      <div className="container-page py-24">
        <div className="card-base mx-auto max-w-md p-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-danger-light text-danger">
            <ShieldX className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-extrabold text-foreground">{t("cert.invalid")}</h1>
        </div>
      </div>
    );
  }

  const student = cert.students;
  const fullName = student?.profiles
    ? `${student.profiles.first_name_ar || ""} ${student.profiles.last_name_ar || ""}`.trim()
    : "";

  return (
    <div className="container-page py-16">
      <div className="card-base relative mx-auto max-w-2xl overflow-hidden p-10 text-center">
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-l from-primary via-accent to-success" />
        <div className="mx-auto mb-6 flex w-fit items-center justify-center">
          <Logo size={60} withText={false} />
        </div>

        <div className="flex items-center justify-center gap-2 text-success">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-sm font-bold">{t("cert.verifyText")}</span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-foreground">{t("cert.title")}</h1>

        <div className="mt-8 space-y-4">
          <p className="text-sm text-muted">{t("cert.thisCertifies")}</p>
          <p className="text-3xl font-extrabold text-primary">{fullName}</p>
          <p className="text-sm text-muted">{t("cert.hasCompleted")}</p>
          <p className="text-xl font-bold text-foreground">{cert.title}</p>

          <div className="mx-auto mt-6 flex max-w-xs flex-col divide-y divide-slate-100 rounded-xl border border-slate-100 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-muted">{t("cert.issuedBy")}</span>
              <span className="font-bold text-foreground">{cert.issuer_name}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-muted">{t("cert.certificateId")}</span>
              <span dir="ltr" className="font-mono text-xs font-bold text-foreground">
                {cert.certificate_number}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-muted">{t("cert.date")}</span>
              <span className="font-bold text-foreground">{formatDate(cert.issue_date, i18n.language)}</span>
            </div>
            {cert.instructor_name && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span className="text-muted">{i18n.language === "fr" ? "Enseignant encadrant" : "الأستاذ المشرف"}</span>
                <span className="font-bold text-foreground">{cert.instructor_name}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-muted">{i18n.language === "fr" ? "Type" : "النوع"}</span>
              <span className="font-bold text-foreground">
                {cert.type === "internship" ? t("cert.typeInternship") : t("cert.typeWorkshop")}
              </span>
            </div>
          </div>

          <div className="mx-auto mt-4 flex w-fit items-center justify-center rounded-xl bg-white p-3">
            <QRCodeSVG value={`${window.location.origin}${window.location.pathname}#/certificates/${cert.id}`} size={112} level="M" />
          </div>
          {typeof cert.details?.company_name === "string" && (
            <p className="text-sm text-muted">
              {i18n.language === "fr" ? "Entreprise de stage" : "مؤسسة التربص"}: <b className="text-foreground">{String(cert.details.company_name)}</b>
            </p>
          )}
          {typeof cert.details?.university_name === "string" && (
            <p className="text-sm text-muted">
              {i18n.language === "fr" ? "Université" : "الجامعة"}: <b className="text-foreground">{String(cert.details.university_name)}</b>
            </p>
          )}
          {typeof cert.details?.specialization === "string" && (
            <p className="text-sm text-muted">
              {i18n.language === "fr" ? "Spécialité" : "التخصص"}: <b className="text-foreground">{String(cert.details.specialization)}</b>
            </p>
          )}
          {typeof cert.details?.start_date === "string" && typeof cert.details?.end_date === "string" && (
            <p className="text-sm text-muted">
              {i18n.language === "fr" ? "Période" : "الفترة"}: <b className="text-foreground">{String(cert.details.start_date)} – {String(cert.details.end_date)}</b>
            </p>
          )}
          {typeof cert.details?.duration_months === "number" && (
            <p className="text-sm text-muted">
              {i18n.language === "fr" ? "Durée" : "المدة"}: <b className="text-foreground">{cert.details.duration_months} {i18n.language === "fr" ? "mois" : "أشهر"}</b>
            </p>
          )}
          {typeof cert.details?.location === "string" && (
            <p className="text-sm text-muted">
              {i18n.language === "fr" ? "Lieu" : "المكان"}: <b className="text-foreground">{String(cert.details.location)}</b>
            </p>
          )}
          {typeof cert.details?.program_content === "string" && (
            <div className="mx-auto max-w-lg text-sm">
              <p className="font-bold text-foreground">{i18n.language === "fr" ? "Programme" : "محتوى التربص"}</p>
              <p className="mt-1 whitespace-pre-line text-muted">{String(cert.details.program_content)}</p>
            </div>
          )}
          <Button variant="outline" className="mt-4 print:hidden" onClick={() => window.print()}>
            <Award />
            {t("cert.download")}
          </Button>
        </div>
      </div>
    </div>
  );
}