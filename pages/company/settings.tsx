import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Languages, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { setLocale } from "@/i18n";

function CompanySettings() {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);
  const [newAppNotif, setNewAppNotif] = useState(true);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("common.settings")}</h1>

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

      <div className="card-base space-y-5 p-6">
        <h2 className="text-base font-bold text-foreground">{t("common.notifications")}</h2>
        {[
          { label: fr ? "Notifications email" : "إشعارات البريد الإلكتروني", value: emailNotif, set: setEmailNotif },
          { label: "Push", value: pushNotif, set: setPushNotif },
          { label: fr ? "Nouvelles candidatures" : "طلبات الترشح الجديدة", value: newAppNotif, set: setNewAppNotif },
        ].map((row) => (
          <div key={row.label} className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-foreground">{row.label}</p>
            <Switch checked={row.value} onCheckedChange={row.set} />
          </div>
        ))}
      </div>

      <Button onClick={() => toast.success(t("common.savedSuccessfully"))}>
        <Save />
        {t("common.save")}
      </Button>
    </div>
  );
}

export default CompanySettings;