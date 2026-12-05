import { useTranslation } from "react-i18next";
import { Heart, Eye, ShieldCheck, Building2, GraduationCap, Presentation, Landmark } from "lucide-react";
import { Logo } from "@/components/shared/logo";

export default function About() {
  const { t } = useTranslation();

  const values = [
    { icon: ShieldCheck, title: t("about.value1"), text: t("about.value1Text") },
    { icon: Heart, title: t("about.value2"), text: t("about.value2Text") },
    { icon: Eye, title: t("about.value3"), text: t("about.value3Text") },
  ];

  const targets = [
    { icon: GraduationCap, label: t("about.target1") },
    { icon: Presentation, label: t("about.target2") },
    { icon: Building2, label: t("about.target3") },
    { icon: Landmark, label: t("about.target4") },
  ];

  return (
    <div className="container-page py-14">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mx-auto mb-6 flex w-fit items-center justify-center">
          <Logo size={72} />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-foreground">{t("about.title")}</h1>
        <p className="mt-3 text-sm text-muted">Training Research Business</p>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <div className="card-base p-8">
          <h2 className="text-xl font-extrabold text-foreground">{t("about.mission")}</h2>
          <p className="mt-3 leading-relaxed text-muted">{t("about.missionText")}</p>
        </div>
        <div className="card-base p-8">
          <h2 className="text-xl font-extrabold text-foreground">{t("about.vision")}</h2>
          <p className="mt-3 leading-relaxed text-muted">{t("about.visionText")}</p>
        </div>
      </div>

      <div className="mt-14">
        <h2 className="mb-6 text-center text-2xl font-extrabold text-foreground">{t("about.valuesTitle")}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {values.map((v) => (
            <div key={v.title} className="card-base p-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <v.icon className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-foreground">{v.title}</h3>
              <p className="mt-2 text-sm text-muted">{v.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-14">
        <h2 className="mb-6 text-center text-2xl font-extrabold text-foreground">{t("about.targetTitle")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {targets.map((target) => (
            <div key={target.label} className="card-base flex items-center gap-3 p-5">
              <target.icon className="h-5 w-5 shrink-0 text-primary" />
              <span className="text-sm font-bold text-foreground">{target.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}