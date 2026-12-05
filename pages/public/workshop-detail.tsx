import { useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  ExternalLink,
  Users,
  Video,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ErrorState } from "@/components/shared/empty-state";
import { useWorkshop, useRegisterWorkshop } from "@/hooks/use-workshops";
import { usePlatformSettings } from "@/hooks/use-admin";
import { useAuth } from "@/hooks/use-auth";
import { getWorkshopPricing } from "@/lib/workshop-pricing";
import { formatDate } from "@/lib/utils";

export default function WorkshopDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { session } = useAuth();
  const { data: paymentSettings } = usePlatformSettings();
  const { data: workshop, isLoading, isError, refetch } = useWorkshop(id);
  const register = useRegisterWorkshop();
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("baridi_mob");
  const [paymentReference, setPaymentReference] = useState("");

  const instructionsKey = paymentMethod === "bank_transfer"
    ? "bank_transfer_instructions"
    : paymentMethod === "baridi_mob"
      ? "baridi_mob_instructions"
      : "edahabia_checkout_url";
  const paymentInstructions = (paymentSettings?.[instructionsKey] as string | undefined) || "";

  const submitRegistration = (method?: string, reference?: string) => {
    register.mutate(
      { workshopId: id!, paymentMethod: method, transactionReference: reference },
      {
        onSuccess: () => {
          setPaymentDialogOpen(false);
          toast.success(method
            ? (fr ? "Demande envoyée. L'inscription sera confirmée après vérification du paiement." : "أُرسل طلب الدفع، ويُؤكد التسجيل بعد مراجعة الإدارة.")
            : t("workshop.registerSuccess"));
          void refetch();
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="container-page py-16">
        <div className="h-72 animate-pulse rounded-3xl bg-slate-100" />
      </div>
    );
  }

  if (isError || !workshop) {
    return (
      <div className="container-page py-16">
        <ErrorState message={t("opp.notFound")} onRetry={() => void refetch()} />
      </div>
    );
  }

  const title = fr ? workshop.title_fr || workshop.title_ar : workshop.title_ar;
  const desc = fr ? workshop.description_fr || workshop.description || "" : workshop.description || "";
  const teacher = workshop.teachers as any;
  const start = workshop.date ? new Date(workshop.date) : null;
  const pricing = getWorkshopPricing(workshop);

  const registerNow = () => {
    if (!session) {
      toast.info(t("nav.login"));
      return;
    }
    if (pricing.isFree) submitRegistration();
    else {
      setPaymentReference("");
      setPaymentDialogOpen(true);
    }
  };

  return (
    <div className="container-page py-10">
      <Link to="/workshops" className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-primary">
        <ArrowLeft className="rtl-flip" />
        {t("nav.workshops")}
      </Link>

      <div className="card-base overflow-hidden">
        <div className="relative h-60 bg-gradient-to-l from-primary to-primary-dark md:h-72">
          {workshop.cover_image_url ? (
            <img src={workshop.cover_image_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-7xl">🎓</div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <div className="absolute bottom-4 start-6 flex flex-wrap items-center gap-2">
            {pricing.isFree ? (
              <Badge className="bg-white/90 text-success">{t("workshop.free")}</Badge>
            ) : pricing.isOffer ? (
              <Badge className="bg-white/90 text-accent-dark">{t("workshop.offer")}</Badge>
            ) : (
              <Badge className="bg-white/90 text-accent-dark">
                {t("workshop.price")}: {pricing.price} DZD
              </Badge>
            )}
            {pricing.offerEndsAt && (
              <Badge className="bg-white/90 text-accent-dark">
                {t("workshop.offerUntil")} {formatDate(pricing.offerEndsAt, i18n.language)}
              </Badge>
            )}
            {pricing.freeUntil && (
              <Badge className="bg-white/90 text-success">
                {t("workshop.freeUntil")} {formatDate(pricing.freeUntil, i18n.language)}
              </Badge>
            )}
            <Badge className="bg-white/90" variant="muted">
              {fr ? "" : workshop.status === "published" ? t("workshop.statusPublished") : t("workshop.statusDraft")}
            </Badge>
          </div>
        </div>

        <div className="grid gap-8 p-6 lg:grid-cols-3 lg:p-10">
          <div className="lg:col-span-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{title}</h1>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-primary" />
                {start ? formatDate(workshop.date, i18n.language) : "—"}
                {workshop.start_time ? ` • ${workshop.start_time.slice(0, 5)}` : ""}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                {workshop.duration_minutes ? `${workshop.duration_minutes} ${t("common.minutes")}` : "—"}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" />
                {workshop.capacity} {t("workshop.capacity")}
              </span>
            </div>

            {teacher?.profiles && (
              <div className="mt-6 flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-base font-bold text-primary">
                  {(teacher.profiles.first_name_ar || "؟").charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">{t("workshop.instructor")}</p>
                  <p className="text-sm text-muted">
                    {teacher.profiles.first_name_ar} {teacher.profiles.last_name_ar}
                  </p>
                </div>
              </div>
            )}

            {desc && (
              <div className="mt-6">
                <h2 className="mb-2 text-lg font-bold text-foreground">{t("workshop.description")}</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{desc}</p>
              </div>
            )}

            {workshop.meeting_link && workshop.status === "published" && (
              <a href={workshop.meeting_link} target="_blank" rel="noreferrer">
                <Button variant="accent" className="mt-6">
                  <Video />
                  {t("workshop.join")}
                  <ExternalLink />
                </Button>
              </a>
            )}
          </div>

          <aside className="lg:mt-1">
            <div className="card-base sticky top-24 space-y-4 p-6">
              <h2 className="text-sm font-bold text-muted">{t("workshop.register")}</h2>
              <div className="space-y-2">
                <p className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-muted">{t("workshop.price")}</span>
                  <span className="flex flex-wrap items-center gap-2 font-bold text-foreground">
                    {pricing.isFree ? (
                      <span className="text-success">{t("workshop.free")}</span>
                    ) : (
                      <>
                        {pricing.normalPrice != null && (
                          <span className="text-xs font-semibold text-muted line-through">{pricing.normalPrice} DZD</span>
                        )}
                        <span>{pricing.price} DZD</span>
                      </>
                    )}
                  </span>
                </p>
                <p className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-muted">{t("workshop.capacity")}</span>
                  <span className="font-semibold">{workshop.capacity} {t("workshop.attendees")}</span>
                </p>
              </div>
              <Button className="w-full" size="lg" onClick={registerNow} loading={register.isPending}>
                {t("workshop.register")}
              </Button>
              {!pricing.isFree && <p className="text-center text-xs text-muted">{t("workshop.paymentDemo")}</p>}
            </div>
          </aside>
        </div>
        <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{fr ? "Paiement de l'atelier" : "دفع رسوم الورشة"}</DialogTitle>
              <DialogDescription>{title} · {pricing.price} DZD</DialogDescription>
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
              {paymentInstructions ? (
                paymentMethod === "edahabia" ? (
                  <a href={paymentInstructions} target="_blank" rel="noreferrer" className="block rounded-lg bg-primary-50 p-3 text-sm font-bold text-primary underline">
                    {fr ? "Ouvrir la page de paiement sécurisée" : "فتح صفحة الدفع الآمنة"}
                  </a>
                ) : <p className="rounded-lg bg-slate-50 p-3 text-sm text-muted">{paymentInstructions}</p>
              ) : (
                <p className="rounded-lg bg-warning-light p-3 text-sm text-warning-dark">
                  {fr ? "Les coordonnées de paiement ne sont pas configurées." : "لم تُضف الإدارة تعليمات وسيلة الدفع هذه بعد."}
                </p>
              )}
              <div className="space-y-1.5">
                <Label>{fr ? "Référence de transaction" : "مرجع العملية بعد الدفع"}</Label>
                <Input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} dir="ltr" />
              </div>
              <p className="text-xs text-muted">{fr ? "Votre inscription sera confirmée après vérification administrative." : "يُسجل طلبك بانتظار تحقق الإدارة من الدفع."}</p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>{t("common.cancel")}</Button>
              <Button
                loading={register.isPending}
                disabled={!paymentInstructions.trim()}
                onClick={() => {
                  if (!paymentReference.trim()) {
                    toast.error(fr ? "Saisissez la référence du paiement." : "أدخل مرجع الدفع.");
                    return;
                  }
                  submitRegistration(paymentMethod, paymentReference.trim());
                }}
              >
                {fr ? "Envoyer la référence" : "إرسال مرجع الدفع"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}