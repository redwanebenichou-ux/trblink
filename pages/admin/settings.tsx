import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ContactRound, Languages, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { setLocale } from "@/i18n";
import { usePlatformSettings, useSavePlatformSettings } from "@/hooks/use-admin";

function AdminSettings() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const { data } = usePlatformSettings();
  const saveSettings = useSavePlatformSettings();

  const [commission, setCommission] = useState("10");
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);

  const [mapUrl, setMapUrl] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [facebook, setFacebook] = useState("");
  const [instagram, setInstagram] = useState("");
  const [bankInstructions, setBankInstructions] = useState("");
  const [baridiInstructions, setBaridiInstructions] = useState("");
  const [edahabiaUrl, setEdahabiaUrl] = useState("");
  const [dualMentorshipPrice, setDualMentorshipPrice] = useState("1500");
  const [certificatePrice, setCertificatePrice] = useState("500");

  useEffect(() => {
    const raw = (data as Record<string, unknown>) ?? {};
    if (raw.commission_percent != null) setCommission(String(raw.commission_percent));
    setMapUrl((raw.contact_map_url as string) ?? "");
    setAddress((raw.contact_address as string) ?? "");
    setPhone((raw.contact_phone as string) ?? "");
    setEmail((raw.contact_email as string) ?? "");
    setFacebook((raw.contact_facebook as string) ?? "");
    setInstagram((raw.contact_instagram as string) ?? "");
    setBankInstructions((raw.bank_transfer_instructions as string) ?? "");
    setBaridiInstructions((raw.baridi_mob_instructions as string) ?? "");
    setEdahabiaUrl((raw.edahabia_checkout_url as string) ?? "");
  }, [data]);

  useEffect(() => {
    let active = true;
    void supabase.from("service_prices").select("service_type, amount").then(({ data: prices, error }) => {
      if (error) {
        toast.error(error.message);
        return;
      }
      if (!active) return;
      for (const price of prices || []) {
        if (price.service_type === "dual_supervision") setDualMentorshipPrice(String(price.amount));
        if (price.service_type === "certificate") setCertificatePrice(String(price.amount));
      }
    });
    return () => { active = false; };
  }, []);

  const savePaidServices = async () => {
    const feeMentorship = Number(dualMentorshipPrice);
    const feeCertificate = Number(certificatePrice);
    if (!Number.isFinite(feeMentorship) || feeMentorship <= 0 || !Number.isFinite(feeCertificate) || feeCertificate <= 0) {
      toast.error(fr ? "Saisissez des prix valides." : "أدخل أسعارًا صحيحة.");
      return;
    }
    const { error: pricesError } = await supabase.from("service_prices").upsert([
      { service_type: "dual_supervision", amount: feeMentorship },
      { service_type: "certificate", amount: feeCertificate },
    ]);
    if (pricesError) {
      toast.error(pricesError.message);
      return;
    }
    saveSettings.mutate(
      {
        bank_transfer_instructions: bankInstructions,
        baridi_mob_instructions: baridiInstructions,
        edahabia_checkout_url: edahabiaUrl,
      },
      {
        onSuccess: () => toast.success(fr ? "Services enregistrés." : "تم حفظ الخدمات وإعدادات الدفع."),
        onError: (error) => toast.error(error.message),
      }
    );
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("common.settings")}</h1>

      <div className="card-base space-y-5 p-6">
        <h2 className="text-base font-bold text-foreground">{t("admin.platformSettings")}</h2>
        <div className="space-y-1.5">
          <Label>{t("admin.commissionPercent")}</Label>
          <Input type="number" dir="ltr" min={0} max={100} value={commission} onChange={(e) => setCommission(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold text-foreground">{fr ? "Notifications email" : "إشعارات البريد الإلكتروني"}</p>
          <Switch checked={emailNotif} onCheckedChange={setEmailNotif} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold text-foreground">Push</p>
          <Switch checked={pushNotif} onCheckedChange={setPushNotif} />
        </div>
        <Button
          loading={saveSettings.isPending}
          onClick={() =>
            saveSettings.mutate(
              { commission_percent: Number(commission) || 0 },
              { onSuccess: () => toast.success(t("admin.settingsSaved")), onError: (e) => toast.error(e.message) }
            )
          }
        >
          <Save /> {t("common.save")}
        </Button>
      </div>

      <div className="card-base space-y-5 p-6">
        <h2 className="text-base font-bold text-foreground">{fr ? "Tarifs et moyens de paiement" : "رسوم الخدمات وطرق الدفع"}</h2>
        <p className="text-sm text-muted">{fr ? "Les paiements sont vérifiés manuellement par l'administration. Un lien de paiement Edahabia exige un prestataire configuré." : "تتحقق الإدارة يدويًا من التحويلات. يتطلب الدفع بالبطاقة الذهبية رابط مزود دفع فعلي."}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{fr ? "Encadrement universitaire supplémentaire (DZD)" : "رسوم المشرف الجامعي الإضافي (دج)"}</Label>
            <Input type="number" min="1" step="50" dir="ltr" value={dualMentorshipPrice} onChange={(event) => setDualMentorshipPrice(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{fr ? "Certificat de stage (DZD)" : "رسوم شهادة التربص (دج)"}</Label>
            <Input type="number" min="1" step="50" dir="ltr" value={certificatePrice} onChange={(event) => setCertificatePrice(event.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>{fr ? "Instructions virement bancaire / CCP" : "تعليمات التحويل البنكي أو البريدي"}</Label>
            <Input value={bankInstructions} onChange={(event) => setBankInstructions(event.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Baridi Mob</Label>
            <Input value={baridiInstructions} onChange={(event) => setBaridiInstructions(event.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>{fr ? "Lien du prestataire Edahabia" : "رابط مزود الدفع بالبطاقة الذهبية"}</Label>
            <Input dir="ltr" type="url" value={edahabiaUrl} onChange={(event) => setEdahabiaUrl(event.target.value)} placeholder="https://..." />
          </div>
        </div>
        <Button loading={saveSettings.isPending} onClick={() => void savePaidServices()}>
          <Save /> {t("common.save")}
        </Button>
      </div>

      <div className="card-base space-y-5 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <ContactRound className="h-5 w-5 text-primary" />
          {t("admin.contactInfo")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("admin.contactAddress")}</Label>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="شارع 01 ديديوش مراد، الجزائر العاصمة" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.contactMap")}</Label>
            <Input dir="ltr" value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} placeholder="https://maps.google.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.contactPhone")}</Label>
            <Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0550 00 00 00" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.contactEmail")}</Label>
            <Input dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@example.com" />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.contactFacebook")}</Label>
            <Input dir="ltr" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label>{t("admin.contactInstagram")}</Label>
            <Input dir="ltr" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/..." />
          </div>
        </div>
        <Button
          loading={saveSettings.isPending}
          onClick={() =>
            saveSettings.mutate(
              {
                contact_map_url: mapUrl,
                contact_address: address,
                contact_phone: phone,
                contact_email: email,
                contact_facebook: facebook,
                contact_instagram: instagram,
              },
              { onSuccess: () => toast.success(t("admin.settingsSaved")), onError: (e) => toast.error(e.message) }
            )
          }
        >
          <Save /> {t("common.save")}
        </Button>
      </div>

      <div className="card-base space-y-5 p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <Languages className="h-5 w-5 text-primary" />
          {t("common.language")}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setLocale("ar")}
            className={`rounded-xl border-2 p-4 text-sm font-bold transition-all ${!fr ? "border-primary bg-primary-50 text-primary" : "border-slate-100 text-muted"}`}
          >
            العربية
          </button>
          <button
            onClick={() => setLocale("fr")}
            className={`rounded-xl border-2 p-4 text-sm font-bold transition-all ${fr ? "border-primary bg-primary-50 text-primary" : "border-slate-100 text-muted"}`}
          >
            Français
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminSettings;