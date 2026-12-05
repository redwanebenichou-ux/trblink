import { useTranslation } from "react-i18next";
import { Award, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useStudentCertificates } from "@/hooks/use-student";
import { formatDate } from "@/lib/utils";

export default function StudentCertificates() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { profile } = useAuth();
  const { data, isLoading } = useStudentCertificates(profile?.id);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.certificates")}</h1>

      {isLoading ? (
        <LoadingScreen />
      ) : !data?.length ? (
        <EmptyState icon={<Award className="h-6 w-6" />} title={t("profile.noCertificates")} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((c) => (
            <div key={c.id} className="card-base p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success-light text-success">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <Badge variant="success">{c.type === "internship" ? t("cert.typeInternship") : t("cert.typeWorkshop")}</Badge>
                    <p className="mt-1 text-base font-extrabold text-foreground">{c.title}</p>
                  </div>
                </div>
                <QRCodeSVG
                  value={`${window.location.origin}${window.location.pathname}#/certificates/${c.id}`}
                  size={64}
                  level="M"
                  aria-label={fr ? "QR code de vérification" : "رمز التحقق QR"}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted">{t("cert.issuedBy")}</p>
                  <p className="font-bold text-foreground">{c.issuer_name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">{t("cert.date")}</p>
                  <p className="font-bold text-foreground">{formatDate(c.issue_date, i18n.language)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted">{t("cert.certificateId")}</p>
                  <p dir="ltr" className="font-mono text-xs font-bold text-foreground">{c.certificate_number}</p>
                </div>
                {typeof c.details?.company_name === "string" && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted">{fr ? "Entreprise de stage" : "مؤسسة التربص"}</p>
                    <p className="font-bold text-foreground">{String(c.details.company_name)}</p>
                  </div>
                )}
                {typeof c.details?.university_name === "string" && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted">{fr ? "Université" : "الجامعة"}</p>
                    <p className="font-bold text-foreground">{c.details.university_name}</p>
                  </div>
                )}
                {c.instructor_name && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted">{fr ? "Enseignant encadrant" : "الأستاذ المشرف"}</p>
                    <p className="font-bold text-foreground">{c.instructor_name}</p>
                  </div>
                )}
                {typeof c.details?.start_date === "string" && typeof c.details?.end_date === "string" && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted">{fr ? "Période de stage" : "مدة التربص"}</p>
                    <p className="font-bold text-foreground">{String(c.details.start_date)} – {String(c.details.end_date)}</p>
                  </div>
                )}
                {typeof c.details?.duration_months === "number" && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted">{fr ? "Durée" : "المدة"}</p>
                    <p className="font-bold text-foreground">{c.details.duration_months} {fr ? "mois" : "أشهر"}</p>
                  </div>
                )}
                {typeof c.details?.location === "string" && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted">{fr ? "Lieu" : "المكان"}</p>
                    <p className="font-bold text-foreground">{c.details.location}</p>
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-50 pt-4">
                <a href={`${window.location.pathname}#/certificates/${c.id}`} target="_blank" rel="noreferrer" className="flex-1">
                  <Button className="w-full" variant="outline">
                    <QrCode />
                    {fr ? "Vérifier" : "التحقق"}
                  </Button>
                </a>
                <a href={`${window.location.pathname}#/certificates/${c.id}`} target="_blank" rel="noreferrer" className="flex-1">
                  <Button className="w-full">
                    <Award />
                    {t("cert.download")}
                  </Button>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}