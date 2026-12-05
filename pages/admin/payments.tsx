import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { BadgeCheck, BookOpen, CreditCard, Search, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/empty-state";
import { usePayments } from "@/hooks/use-admin";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/lib/utils";
import type { Payment } from "@/lib/database.types";

const FK_FORMAT = (n: number) => new Intl.NumberFormat("fr-DZ").format(n);

export default function AdminPayments() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const queryClient = useQueryClient();
  const { data, isLoading, isError: paymentsError } = usePayments();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [partnerType, setPartnerType] = useState<"university" | "company">("university");
  const [partnerName, setPartnerName] = useState("");
  const [partnerAmount, setPartnerAmount] = useState("");
  const [partnerReference, setPartnerReference] = useState("");
  const [partnerMethod, setPartnerMethod] = useState("bank_transfer");

  const { data: reports, isError: reportsError } = useQuery({
    queryKey: ["admin-training-reports"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("internship_reports").select("*, students(*, profiles(*))").order("created_at", { ascending: false });
      if (error) throw error;
      return rows || [];
    },
  });
  const { data: payouts, isError: payoutsError } = useQuery({
    queryKey: ["admin-report-payouts"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("report_payouts").select("*, students(*, profiles(*), student_payout_accounts(*)), internship_reports(title)").order("created_at", { ascending: false });
      if (error) throw error;
      return rows || [];
    },
  });
  const { data: subscriptions, isError: subscriptionsError } = useQuery({
    queryKey: ["partner-subscriptions"],
    queryFn: async () => {
      const { data: rows, error } = await supabase.from("partner_subscriptions").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return rows || [];
    },
  });

  const rows = (data || []).filter((p) => {
    if (!q) return true;
    return (p.workshops?.title_ar || "").toLowerCase().includes(q.toLowerCase()) ||
      (p.profiles?.email || "").toLowerCase().includes(q.toLowerCase()) ||
      p.service_type.toLowerCase().includes(q.toLowerCase()) ||
      (p.transaction_reference || "").toLowerCase().includes(q.toLowerCase());
  });

  const update = async (p: Payment) => {
    if (p.status !== "pending") return;
    setBusy(p.id);
    const { error } = await supabase.from("payments").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", p.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    void queryClient.invalidateQueries({ queryKey: ["payments"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-revenue"] });
    void queryClient.invalidateQueries({ queryKey: ["report-payouts"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-report-payouts"] });
    void queryClient.invalidateQueries({ queryKey: ["student-service-payments"] });
    toast.success(t("common.savedSuccessfully"));
  };

  const reviewReport = async (id: string, status: "published" | "rejected") => {
    const { error } = await supabase.from("internship_reports").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    void queryClient.invalidateQueries({ queryKey: ["admin-training-reports"] });
    void queryClient.invalidateQueries({ queryKey: ["training-reports"] });
    toast.success(t("common.savedSuccessfully"));
  };

  const markPayoutPaid = async (id: string) => {
    const { error } = await supabase.from("report_payouts").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    void queryClient.invalidateQueries({ queryKey: ["admin-report-payouts"] });
    void queryClient.invalidateQueries({ queryKey: ["report-payouts"] });
    toast.success(t("common.savedSuccessfully"));
  };

  const createSubscription = async () => {
    const amount = Number(partnerAmount);
    if (!partnerName.trim() || !Number.isFinite(amount) || amount <= 0) {
      toast.error(fr ? "Saisissez un partenaire et un montant valide." : "أدخل اسم المؤسسة ومبلغًا صحيحًا.");
      return;
    }
    const { error } = await supabase.from("partner_subscriptions").insert({
      partner_type: partnerType,
      partner_id: null,
      partner_name: partnerName.trim(),
      amount,
      payment_method: partnerMethod,
      transaction_reference: partnerReference.trim() || null,
    });
    if (error) return toast.error(error.message);
    setPartnerName("");
    setPartnerAmount("");
    setPartnerReference("");
    void queryClient.invalidateQueries({ queryKey: ["partner-subscriptions"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-revenue"] });
    toast.success(fr ? "Abonnement ajouté en attente de vérification." : "تم تسجيل الاشتراك بانتظار التحقق.");
  };

  const setSubscriptionPaid = async (id: string) => {
    const { error } = await supabase.from("partner_subscriptions").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    void queryClient.invalidateQueries({ queryKey: ["partner-subscriptions"] });
    void queryClient.invalidateQueries({ queryKey: ["admin-revenue"] });
    toast.success(t("common.savedSuccessfully"));
  };

  if (isLoading) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (paymentsError || reportsError || payoutsError || subscriptionsError) {
    return <ErrorState message={fr ? "Impossible de charger les paiements et les revenus. Vérifiez la migration Supabase 0011." : "تعذر تحميل المدفوعات والإيرادات. تحقق من تطبيق ترحيل Supabase رقم 0011."} />;
  }

  const paidRows = (data || []).filter((p) => p.status === "paid");
  const total = paidRows.reduce((s, p) => s + p.amount, 0);
  const fees = paidRows.reduce((s, p) => s + p.platform_fee, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("admin.payments")}</h1>
        <div className="flex items-center gap-3 text-sm font-bold text-muted">
          <span>{t("admin.amount")}: <b className="text-foreground">{FK_FORMAT(total)} DZD</b></span>
          <span>{t("admin.platformFee")}: <b className="text-foreground">{FK_FORMAT(fees)} DZD</b></span>
          <div className="relative w-full max-w-xs">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input dir="auto" className="ps-9" placeholder={t("common.search")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      <section className="card-base space-y-4 p-5">
        <div className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary" /><h2 className="font-bold">{fr ? "Modération des rapports" : "مراجعة تقارير التربص"}</h2></div>
        {reports?.filter((report) => report.status === "pending").length ? reports.filter((report) => report.status === "pending").map((report) => (
          <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3">
            <div className="min-w-0">
              <p className="font-bold">{report.title}</p>
              <p className="text-xs text-muted">{report.students?.profiles?.email || "—"} · {FK_FORMAT(Number(report.price))} DZD</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => void reviewReport(report.id, "published")}><BadgeCheck />{fr ? "Publier" : "اعتماد"}</Button>
              <Button size="sm" variant="outline" onClick={() => void reviewReport(report.id, "rejected")}>{fr ? "Refuser" : "رفض"}</Button>
            </div>
          </div>
        )) : <p className="text-sm text-muted">{fr ? "Aucun rapport à vérifier." : "لا توجد تقارير بانتظار المراجعة."}</p>}
      </section>

      <section className="card-base space-y-4 p-5">
        <div className="flex items-center gap-2"><Wallet className="h-5 w-5 text-primary" /><h2 className="font-bold">{fr ? "Versements aux auteurs" : "تحويل أرباح أصحاب التقارير"}</h2></div>
        {payouts?.length ? payouts.map((payout) => {
          const account = payout.students?.student_payout_accounts;
          return (
            <div key={payout.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-50 py-2">
              <div>
                <p className="font-semibold">{payout.students?.profiles?.email || payout.student_id} · {payout.internship_reports?.title}</p>
                {account && (
                  <p className="text-xs text-muted">
                    {account.payment_method} · {account.account_holder} · {account.account_details}
                  </p>
                )}
                <p className="text-xs text-muted">{FK_FORMAT(Number(payout.amount))} DZD · {payout.status}</p>
              </div>
              {payout.status === "pending" && <Button size="sm" onClick={() => void markPayoutPaid(payout.id)}>{fr ? "Marquer versé" : "تأكيد التحويل"}</Button>}
            </div>
          );
        }) : <p className="text-sm text-muted">{fr ? "Aucun versement enregistré." : "لا توجد أرباح مسجلة بعد."}</p>}
        <p className="text-xs text-muted">{fr ? "Le versement au bénéficiaire est effectué manuellement par l'administration." : "تُحوّل حصة الطالب يدويًا من الإدارة بعد تأكيد عملية الشراء."}</p>
      </section>

      <section className="card-base space-y-4 p-5">
        <h2 className="font-bold">{fr ? "Abonnements universités et entreprises" : "اشتراكات الجامعات والمؤسسات"}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={partnerType} onValueChange={(value) => setPartnerType(value as "university" | "company")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="university">{fr ? "Université" : "جامعة"}</SelectItem>
              <SelectItem value="company">{fr ? "Entreprise" : "مؤسسة"}</SelectItem>
            </SelectContent>
          </Select>
          <Input value={partnerName} onChange={(event) => setPartnerName(event.target.value)} placeholder={fr ? "Nom du partenaire" : "اسم الشريك"} />
          <Input type="number" min="1" value={partnerAmount} onChange={(event) => setPartnerAmount(event.target.value)} placeholder={fr ? "Montant (DZD)" : "المبلغ (دج)"} />
          <Select value={partnerMethod} onValueChange={setPartnerMethod}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="bank_transfer">{fr ? "Virement bancaire / CCP" : "تحويل بنكي/بريدي"}</SelectItem>
              <SelectItem value="baridi_mob">Baridi Mob</SelectItem>
              <SelectItem value="edahabia">{fr ? "Carte Edahabia" : "البطاقة الذهبية"}</SelectItem>
            </SelectContent>
          </Select>
          <Input value={partnerReference} onChange={(event) => setPartnerReference(event.target.value)} placeholder={fr ? "Référence de paiement (optionnel)" : "مرجع الدفع (اختياري)"} />
          <Button onClick={() => void createSubscription()}>{fr ? "Ajouter un abonnement" : "تسجيل اشتراك"}</Button>
        </div>
        {subscriptions?.length ? subscriptions.map((subscription) => (
          <div key={subscription.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-50 pt-3 text-sm">
            <div><p className="font-bold">{subscription.partner_name} · {subscription.partner_type === "university" ? (fr ? "Université" : "جامعة") : (fr ? "Entreprise" : "مؤسسة")}</p><p className="text-xs text-muted">{subscription.transaction_reference || subscription.payment_method} · {subscription.status}</p></div>
            <div className="flex items-center gap-3"><b>{FK_FORMAT(Number(subscription.amount))} DZD</b>{subscription.status === "pending" && <Button size="sm" onClick={() => void setSubscriptionPaid(subscription.id)}>{fr ? "Confirmer le paiement" : "تأكيد الدفع"}</Button>}</div>
          </div>
        )) : <p className="text-sm text-muted">{fr ? "Aucun abonnement enregistré." : "لم تسجل اشتراكات بعد."}</p>}
      </section>

      {rows.length ? (
        <div className="card-base overflow-x-auto p-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{fr ? "Service" : "الخدمة"}</TableHead>
                <TableHead>{t("auth.email")}</TableHead>
                <TableHead>{t("admin.amount")}</TableHead>
                <TableHead>{t("admin.instructorAmount")}</TableHead>
                <TableHead>{t("admin.status")}</TableHead>
                <TableHead>{t("admin.issueDate")}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-bold text-foreground">
                    {p.service_type === "workshop" ? `${t("nav.workshops")} • ${p.workshops?.title_ar || "—"}` : ({
                      dual_supervision: fr ? "Encadrement universitaire" : "إشراف جامعي إضافي",
                      certificate: fr ? "Certificat de stage" : "شهادة تربص",
                      report_purchase: fr ? "Téléchargement de rapport" : "تحميل تقرير تربص",
                    }[p.service_type] || p.service_type)}
                    <p className="text-xs font-normal text-muted" dir="ltr">{p.transaction_reference || p.payment_method}</p>
                  </TableCell>
                  <TableCell dir="ltr" className="text-muted">{p.profiles?.email || "—"}</TableCell>
                  <TableCell className="font-bold text-foreground">{FK_FORMAT(p.amount)} DZD</TableCell>
                  <TableCell className="text-muted">{p.instructor_amount} DZD</TableCell>
                  <TableCell><StatusBadge kind="payment" status={p.status} /></TableCell>
                  <TableCell className="text-muted">{formatDate(p.created_at, i18n.language)}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" loading={busy === p.id} onClick={() => update(p)} disabled={p.status !== "pending"}>
                      <CreditCard className="me-1 h-3.5 w-3.5" />
                      {fr ? "Confirmer le paiement" : "تأكيد الدفع"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState title={t("common.noData")} />
      )}
    </div>
  );
}