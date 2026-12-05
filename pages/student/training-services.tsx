import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { BookOpen, Download, FileBadge, FileText, Library, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, ErrorState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useAuth } from "@/hooks/use-auth";
import { useStudentApplications } from "@/hooks/use-applications";
import { usePlatformSettings } from "@/hooks/use-admin";
import { supabase } from "@/lib/supabase";
import type { ApplicationWithRelations } from "@/lib/database.types";

type Report = {
  id: string;
  student_id: string;
  application_id: string;
  title: string;
  abstract: string;
  specialization: string | null;
  file_path: string;
  price: number;
  status: "pending" | "published" | "rejected";
  created_at: string;
};

type PaymentTarget = {
  serviceType: "dual_supervision" | "certificate" | "report_purchase";
  applicationId?: string;
  reportId?: string;
  title: string;
  amount: number;
};

const money = (value: number, language: string) =>
  `${new Intl.NumberFormat(language === "fr" ? "fr-DZ" : "ar-DZ").format(value)} DZD`;

export default function StudentTrainingServices() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const queryClient = useQueryClient();
  const { profile } = useAuth();
  const studentId = profile?.id;
  const { data: applications, isLoading: appsLoading, isError: appsError } = useStudentApplications(studentId);
  const { data: platformSettings, isLoading: settingsLoading, isError: settingsError } = usePlatformSettings();
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [price, setPrice] = useState("500");
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<PaymentTarget | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("baridi_mob");
  const [reference, setReference] = useState("");
  const [paying, setPaying] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState("baridi_mob");
  const [payoutHolder, setPayoutHolder] = useState("");
  const [payoutDetails, setPayoutDetails] = useState("");

  const { data: reports, isLoading: reportsLoading, isError: reportsError } = useQuery({
    queryKey: ["training-reports", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("internship_reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Report[];
    },
  });
  const { data: payments, isLoading: paymentsLoading, isError: paymentsError } = useQuery({
    queryKey: ["student-service-payments", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("id, application_id, report_id, service_type, amount, status, payment_method, transaction_reference")
        .eq("user_id", studentId!)
        .in("service_type", ["dual_supervision", "certificate", "report_purchase"])
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
  const { data: prices, isLoading: pricesLoading, isError: pricesError } = useQuery({
    queryKey: ["service-prices"],
    queryFn: async () => {
      const { data, error } = await supabase.from("service_prices").select("service_type, amount");
      if (error) throw error;
      return Object.fromEntries((data || []).map((row) => [row.service_type, Number(row.amount)])) as Record<string, number>;
    },
  });
  const { data: payouts, isError: payoutsError } = useQuery({
    queryKey: ["report-payouts", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase.from("report_payouts").select("*, internship_reports(title)").eq("student_id", studentId!);
      if (error) throw error;
      return data || [];
    },
  });
  const { data: payoutAccount, isLoading: payoutAccountLoading, isError: payoutAccountError } = useQuery({
    queryKey: ["student-payout-account", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase.from("student_payout_accounts").select("*").eq("student_id", studentId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!payoutAccount) return;
    setPayoutMethod(payoutAccount.payment_method);
    setPayoutHolder(payoutAccount.account_holder);
    setPayoutDetails(payoutAccount.account_details);
  }, [payoutAccount]);

  const internshipApplications = useMemo(
    () => (applications || []).filter((item) => item.opportunities?.type === "internship"),
    [applications]
  );
  const acceptedApplications = internshipApplications.filter((item) => item.status === "accepted");
  const reportsByApplication = new Set((reports || []).filter((report) => report.status !== "rejected").map((report) => report.application_id));
  const paidReportIds = new Set((payments || []).filter((payment) => payment.status === "paid" && payment.service_type === "report_purchase").map((payment) => payment.report_id));
  const existingApplicationPayments = new Set((payments || []).filter((payment) => payment.status === "paid" || payment.status === "pending").map((payment) => `${payment.service_type}:${payment.application_id}`));
  const instructionsKey = paymentMethod === "bank_transfer"
    ? "bank_transfer_instructions"
    : paymentMethod === "baridi_mob"
      ? "baridi_mob_instructions"
      : "edahabia_checkout_url";
  const instructions = (platformSettings?.[instructionsKey] as string | undefined) || "";

  const openPayment = (target: PaymentTarget) => {
    setReference("");
    setPaymentMethod("baridi_mob");
    setPaymentTarget(target);
  };

  const submitPayment = async () => {
    if (!paymentTarget || !reference.trim()) {
      toast.error(fr ? "Saisissez la référence du paiement." : "أدخل مرجع الدفع بعد إتمام التحويل.");
      return;
    }
    if (!instructions.trim()) {
      toast.error(fr ? "Les coordonnées de paiement ne sont pas configurées." : "لم تُعدّ الإدارة وسيلة الدفع هذه بعد.");
      return;
    }
    setPaying(true);
    const { error } = await supabase.rpc("create_service_payment", {
      p_service_type: paymentTarget.serviceType,
      p_payment_method: paymentMethod,
      p_transaction_reference: reference.trim(),
      p_application_id: paymentTarget.applicationId || null,
      p_report_id: paymentTarget.reportId || null,
    });
    setPaying(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(fr ? "Demande de paiement envoyée pour vérification." : "تم إرسال طلب الدفع للمراجعة والتأكيد.");
    setPaymentTarget(null);
    void queryClient.invalidateQueries({ queryKey: ["student-service-payments", studentId] });
    void queryClient.invalidateQueries({ queryKey: ["applications", studentId] });
  };

  const uploadReport = async () => {
    if (!studentId || !applicationId || !title.trim() || !abstract.trim() || !reportFile) {
      toast.error(fr ? "Complétez tous les champs et choisissez le rapport PDF." : "أكمل البيانات واختر ملف التقرير PDF.");
      return;
    }
    if (reportFile.type !== "application/pdf" || reportFile.size > 20 * 1024 * 1024) {
      toast.error(fr ? "Le fichier doit être un PDF de 20 Mo maximum." : "يجب أن يكون الملف PDF وبحجم لا يتجاوز 20 ميغابايت.");
      return;
    }
    const safeName = reportFile.name.replace(/[^\w.-]/g, "_");
    const filePath = `${studentId}/${Date.now()}-${safeName}`;
    setUploading(true);
    const { error: fileError } = await supabase.storage.from("internship-reports").upload(filePath, reportFile, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (fileError) {
      setUploading(false);
      toast.error(fileError.message);
      return;
    }
    const reportFields = {
      student_id: studentId,
      application_id: applicationId,
      title: title.trim(),
      abstract: abstract.trim(),
      specialization: specialization.trim() || null,
      file_path: filePath,
      price: Math.max(1, Number(price) || 1),
      status: "pending" as const,
      reviewed_at: null,
    };
    const rejectedReport = reports?.find((report) => report.application_id === applicationId && report.status === "rejected");
    const { error } = rejectedReport
      ? await supabase.from("internship_reports").update(reportFields).eq("id", rejectedReport.id)
      : await supabase.from("internship_reports").insert(reportFields);
    setUploading(false);
    if (error) {
      const { error: cleanupError } = await supabase.storage.from("internship-reports").remove([filePath]);
      if (cleanupError) toast.error(cleanupError.message);
      toast.error(error.message);
      return;
    }
    if (rejectedReport) {
      const { error: oldFileError } = await supabase.storage.from("internship-reports").remove([rejectedReport.file_path]);
      if (oldFileError) toast.error(oldFileError.message);
    }
    toast.success(fr ? "Rapport envoyé pour vérification." : "تم رفع التقرير وإرساله للمراجعة.");
    setTitle("");
    setAbstract("");
    setSpecialization("");
    setApplicationId("");
    setReportFile(null);
    void queryClient.invalidateQueries({ queryKey: ["training-reports", studentId] });
  };

  const savePayoutAccount = async () => {
    if (!studentId || !payoutHolder.trim() || !payoutDetails.trim()) {
      toast.error(fr ? "Complétez le titulaire et les coordonnées de versement." : "أدخل اسم صاحب الحساب وبيانات التحويل.");
      return;
    }
    const { error } = await supabase.from("student_payout_accounts").upsert({
      student_id: studentId,
      payment_method: payoutMethod,
      account_holder: payoutHolder.trim(),
      account_details: payoutDetails.trim(),
      updated_at: new Date().toISOString(),
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(fr ? "Coordonnées de versement enregistrées." : "تم حفظ بيانات استلام الأرباح.");
    void queryClient.invalidateQueries({ queryKey: ["student-payout-account", studentId] });
  };

  const downloadReport = async (report: Report) => {
    const hasPaid = paidReportIds.has(report.id) || report.student_id === studentId;
    if (!hasPaid) {
      const existing = (payments || []).find((payment) => payment.report_id === report.id && payment.status === "pending");
      if (existing) {
        toast.info(fr ? "Votre paiement est en attente de vérification." : "طلب الدفع قيد المراجعة.");
        return;
      }
      openPayment({
        serviceType: "report_purchase",
        reportId: report.id,
        title: report.title,
        amount: Number(report.price),
      });
      return;
    }
    const { data, error } = await supabase.storage.from("internship-reports").createSignedUrl(report.file_path, 60);
    if (error) {
      toast.error(error.message);
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  if (appsLoading || reportsLoading || paymentsLoading || pricesLoading || settingsLoading || payoutAccountLoading) return <LoadingScreen />;
  if (appsError || reportsError || paymentsError || pricesError || payoutsError || settingsError || payoutAccountError) {
    return <ErrorState message={fr ? "Impossible de charger les services. Vérifiez la migration Supabase 0011." : "تعذر تحميل الخدمات. تحقق من تطبيق ترحيل Supabase رقم 0011."} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{fr ? "Services de stage et bibliothèque numérique" : "خدمات التربص والمكتبة الرقمية"}</h1>
        <p className="mt-1 text-sm text-muted">{fr ? "Suivez votre encadrement, obtenez un certificat et partagez vos rapports." : "تابع الإشراف، واطلب شهادة خبرة، وانشر تقريرك في المكتبة الرقمية."}</p>
      </div>

      <section className="card-base p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <FileBadge className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold text-foreground">{fr ? "Encadrement et certificats" : "الإشراف وشهادات الخبرة"}</h2>
        </div>
        {internshipApplications.length ? (
          <div className="space-y-3">
            {internshipApplications.map((item: ApplicationWithRelations) => {
              const dualPending = existingApplicationPayments.has(`dual_supervision:${item.id}`);
              const certPendingOrPaid = existingApplicationPayments.has(`certificate:${item.id}`);
              const completedReport = (reports || []).some((report) => report.application_id === item.id && report.status === "published");
              return (
                <article key={item.id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-foreground">                      {fr ? item.opportunities?.title_fr || item.opportunities?.title_ar || "Internship" : item.opportunities?.title_ar || "تربص"}</p>
                      <p className="mt-1 text-xs text-muted">{item.opportunities?.companies?.company_name || "—"}</p>
                    </div>
                    <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary">
                      {item.supervision_track === "dual"
                        ? `${fr ? "Double encadrement (université + entreprise)" : "إشراف ثنائي: جامعي وتطبيقي"}${item.teachers?.profiles ? ` · ${item.teachers.profiles.first_name_ar || ""} ${item.teachers.profiles.last_name_ar || ""}` : (fr ? " · enseignant à attribuer" : " · بانتظار تعيين الأستاذ")}`
                        : item.university_mentor_paid
                          ? `${fr ? "Encadrement entreprise + universitaire" : "مشرف المؤسسة + المشرف الجامعي المدفوع"}${item.teachers?.profiles ? ` · ${item.teachers.profiles.first_name_ar || ""} ${item.teachers.profiles.last_name_ar || ""}` : (fr ? " · enseignant à attribuer" : " · بانتظار تعيين الأستاذ")}`
                          : item.university_mentor_requested
                            ? (fr ? "Paiement de l'encadrement en attente" : "طلب المشرف الجامعي قيد تأكيد الدفع")
                            : (fr ? "Encadrement par l'entreprise" : "إشراف المؤسسة")}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.status !== "rejected" && item.status !== "cancelled" && item.supervision_track !== "dual" && !item.university_mentor_paid && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={dualPending}
                        onClick={() => openPayment({
                          serviceType: "dual_supervision",
                          applicationId: item.id,
                          title: fr ? "Encadrement universitaire" : "إضافة إشراف جامعي",
                          amount: prices?.dual_supervision || 0,
                        })}
                      >
                        <BookOpen />
                        {dualPending ? (fr ? "Paiement en attente" : "بانتظار تأكيد الدفع") : `${fr ? "Ajouter un enseignant" : "إضافة مشرف جامعي"} · ${money(prices?.dual_supervision || 0, i18n.language)}`}
                      </Button>
                    )}
                    {item.status === "accepted" && completedReport && !certPendingOrPaid && (
                      <Button
                        size="sm"
                        onClick={() => openPayment({
                          serviceType: "certificate",
                          applicationId: item.id,
                          title: fr ? "Certificat de stage" : "شهادة توثيق التربص",
                          amount: prices?.certificate || 0,
                        })}
                      >
                        <FileBadge />
                        {fr ? "Demander un certificat" : "طلب شهادة التربص المدفوعة"} · {money(prices?.certificate || 0, i18n.language)}
                      </Button>
                    )}
                    {item.status === "accepted" && !completedReport && (
                      <p className="self-center text-xs text-muted">{fr ? "Le certificat sera disponible après validation de votre rapport final." : "تتاح الشهادة بعد إتمام التربص واعتماد تقريرك من الإدارة."}</p>
                    )}
                    {certPendingOrPaid && (
                      <p className="self-center text-xs font-semibold text-success">{fr ? "Paiement reçu ou en cours de vérification. Vérifiez vos certificats." : "تم استلام طلب الشهادة أو تأكيده؛ راجع صفحة الشهادات."}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState title={fr ? "Aucune candidature de stage." : "لا توجد طلبات تربص حتى الآن."} />
        )}
      </section>

      <section className="card-base p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold text-foreground">{fr ? "Publier mon rapport de stage" : "إضافة تقرير التربص إلى المكتبة"}</h2>
        </div>
        {acceptedApplications.length === 0 ? (
          <p className="text-sm text-muted">{fr ? "Un stage accepté est nécessaire pour déposer un rapport." : "يلزم وجود تربص مقبول لإيداع التقرير النهائي."}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{fr ? "Stage concerné" : "التربص المرتبط بالتقرير"}</Label>
              <Select value={applicationId} onValueChange={setApplicationId}>
                <SelectTrigger><SelectValue placeholder={fr ? "Choisir un stage" : "اختر التربص"} /></SelectTrigger>
                <SelectContent>
                  {acceptedApplications.filter((item) => !reportsByApplication.has(item.id)).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.opportunities?.title_ar || item.opportunities?.companies?.company_name || item.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{fr ? "Titre du rapport" : "عنوان التقرير"}</Label>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} />
            </div>
            <div className="space-y-1.5">
              <Label>{fr ? "Spécialité" : "التخصص"}</Label>
              <Input value={specialization} onChange={(event) => setSpecialization(event.target.value)} maxLength={120} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{fr ? "Résumé" : "ملخص التقرير"}</Label>
              <textarea className="min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" value={abstract} onChange={(event) => setAbstract(event.target.value)} maxLength={1200} />
            </div>
            <div className="space-y-1.5">
              <Label>{fr ? "Prix de téléchargement (DZD)" : "سعر التحميل (دج)"}</Label>
              <Input type="number" min="1" step="50" dir="ltr" value={price} onChange={(event) => setPrice(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>{fr ? "Fichier PDF (20 Mo max.)" : "ملف PDF (20 ميغابايت كحد أقصى)"}</Label>
              <Input key={reportFile?.name || "report-file"} type="file" accept="application/pdf,.pdf" onChange={(event) => setReportFile(event.target.files?.[0] || null)} />
            </div>
            <div className="sm:col-span-2">
              <Button onClick={() => void uploadReport()} loading={uploading}><FileText /> {fr ? "Envoyer pour validation" : "إرسال التقرير للمراجعة"}</Button>
            </div>
          </div>
        )}
        {!!reports?.filter((report) => report.student_id === studentId).length && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="mb-2 text-sm font-bold">{fr ? "Mes rapports" : "تقاريري"}</h3>
            {reports.filter((report) => report.student_id === studentId).map((report) => (
              <div key={report.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-50 py-2 text-sm">
                <span className="font-semibold">{report.title}</span>
                <span className="text-xs text-muted">
                  {report.status === "published" ? (fr ? "Publié" : "منشور") : report.status === "rejected" ? (fr ? "Refusé" : "مرفوض") : (fr ? "En vérification" : "قيد المراجعة")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card-base p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Library className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold text-foreground">{fr ? "Bibliothèque numérique des rapports" : "المكتبة الرقمية لتقارير التربص"}</h2>
          </div>
          <p className="text-xs text-muted">{fr ? "La part de l'auteur est versée après confirmation du paiement." : "تُسجّل حصة صاحب التقرير كأرباح مستحقة بعد تأكيد الدفع."}</p>
        </div>
        {reports?.filter((report) => report.status === "published").length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {reports.filter((report) => report.status === "published").map((report) => (
              <article key={report.id} className="rounded-xl border border-slate-100 p-4">
                <h3 className="font-bold text-foreground">{report.title}</h3>
                <p className="mt-1 text-xs text-muted">{report.specialization || (fr ? "Spécialité non précisée" : "التخصص غير محدد")}</p>
                <p className="mt-2 line-clamp-3 text-sm text-muted">{report.abstract}</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-sm font-extrabold text-primary">{report.student_id === studentId ? (fr ? "Votre rapport" : "تقريرك") : money(Number(report.price), i18n.language)}</span>
                  <Button size="sm" variant={report.student_id === studentId || paidReportIds.has(report.id) ? "outline" : "default"} onClick={() => void downloadReport(report)}>
                    <Download />
                    {report.student_id === studentId || paidReportIds.has(report.id) ? (fr ? "Télécharger" : "تحميل") : (fr ? "Acheter et télécharger" : "شراء وتحميل")}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title={fr ? "La bibliothèque est vide pour le moment." : "المكتبة فارغة حاليًا."} />
        )}
      </section>

      <section className="card-base space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" /><h2 className="font-bold">{fr ? "Coordonnées pour mes revenus" : "بيانات استلام أرباح التقارير"}</h2></div>
        <p className="text-sm text-muted">{fr ? "Ces coordonnées sont visibles uniquement par vous et l'administration pour le versement manuel de vos revenus." : "تظهر هذه البيانات لك وللإدارة فقط، وتُستخدم لتحويل أرباحك يدويًا."}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select value={payoutMethod} onValueChange={setPayoutMethod}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="baridi_mob">Baridi Mob</SelectItem>
              <SelectItem value="bank_transfer">{fr ? "Virement bancaire / CCP" : "تحويل بنكي أو بريدي"}</SelectItem>
            </SelectContent>
          </Select>
          <Input value={payoutHolder} onChange={(event) => setPayoutHolder(event.target.value)} placeholder={fr ? "Nom du titulaire" : "اسم صاحب الحساب"} />
          <Input className="sm:col-span-2" value={payoutDetails} onChange={(event) => setPayoutDetails(event.target.value)} placeholder={fr ? "Numéro de compte ou téléphone Baridi Mob" : "رقم الحساب أو رقم هاتف بريدي موب"} dir="ltr" />
          <Button className="sm:col-span-2 sm:w-fit" onClick={() => void savePayoutAccount()}>{fr ? "Enregistrer mes coordonnées" : "حفظ بيانات التحويل"}</Button>
        </div>
      </section>

      {!!payouts?.length && (
        <section className="card-base p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" /><h2 className="font-bold">{fr ? "Revenus de mes rapports" : "أرباح تقاريري"}</h2></div>
          {payouts.map((payout) => (
            <div key={payout.id} className="flex flex-wrap justify-between gap-2 border-b border-slate-50 py-2 text-sm">
              <span>{payout.internship_reports?.title || (fr ? "Rapport" : "تقرير")}</span>
              <span className="font-bold">{money(Number(payout.amount), i18n.language)} · {payout.status === "paid" ? (fr ? "Versé" : "تم التحويل") : (fr ? "À verser" : "مستحق بعد مراجعة الإدارة")}</span>
            </div>
          ))}
        </section>
      )}

      <Dialog open={!!paymentTarget} onOpenChange={(open) => !open && setPaymentTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{fr ? "Paiement du service" : "دفع رسوم الخدمة"}</DialogTitle>
            <DialogDescription>{paymentTarget?.title} · {money(paymentTarget?.amount || 0, i18n.language)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>{fr ? "Mode de paiement" : "طريقة الدفع"}</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">{fr ? "Virement bancaire / CCP" : "تحويل بنكي أو بريدي"}</SelectItem>
                  <SelectItem value="baridi_mob">Baridi Mob</SelectItem>
                  <SelectItem value="edahabia">{fr ? "Carte Edahabia" : "البطاقة الذهبية"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {instructions ? (
              paymentMethod === "edahabia" ? (
                <a href={instructions} target="_blank" rel="noreferrer" className="block rounded-lg bg-primary-50 p-3 text-sm font-bold text-primary underline">
                  {fr ? "Ouvrir la page de paiement sécurisée" : "فتح صفحة الدفع الآمنة"}
                </a>
              ) : (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-muted">{instructions}</p>
              )
            ) : (
              <p className="rounded-lg bg-warning-light p-3 text-sm text-warning-dark">{fr ? "Les coordonnées de paiement ne sont pas encore configurées par l'administration." : "لم تُضف الإدارة تعليمات أو رابط الدفع بعد."}</p>
            )}
            <div className="space-y-1.5">
              <Label>{fr ? "Référence de transaction" : "مرجع العملية بعد الدفع"}</Label>
              <Input value={reference} onChange={(event) => setReference(event.target.value)} placeholder={fr ? "Référence ou numéro de transaction" : "رقم العملية أو مرجع التحويل"} dir="ltr" />
            </div>
            <p className="text-xs text-muted">{fr ? "Le paiement reste en attente jusqu'à sa vérification par l'administration." : "يبقى الطلب قيد الانتظار إلى أن تتحقق الإدارة من العملية."}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentTarget(null)}>{t("common.cancel")}</Button>
            <Button onClick={() => void submitPayment()} loading={paying}>{fr ? "Envoyer la référence" : "إرسال مرجع الدفع"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
