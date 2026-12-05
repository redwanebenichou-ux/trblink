import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  GraduationCap,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { OpportunityCard } from "@/components/shared/opportunity-card";
import { WorkshopCard } from "@/components/shared/workshop-card";
import { useOpportunities } from "@/hooks/use-opportunities";
import { useWorkshops } from "@/hooks/use-workshops";
import { useHomeStats } from "@/hooks/use-home-stats";

export default function Landing() {
  const { t } = useTranslation();
  const { data: opps } = useOpportunities({ page: 1, pageSize: 3 });
  const { data: workshops } = useWorkshops("published");
  const { data: statsData } = useHomeStats();

  const features = [
    { icon: Briefcase, title: t("landing.step2Title"), text: t("landing.step2Text") },
    { icon: CalendarDays, title: t("landing.step1Title"), text: t("landing.step1Text") },
    { icon: Award, title: t("landing.step3Title"), text: t("landing.step3Text") },
    { icon: TrendingUp, title: t("landing.step4Title"), text: t("landing.step4Text") },
  ];

  const stats = [
    { value: statsData?.opportunities, label: t("admin.totalOpportunities"), icon: Briefcase },
    { value: statsData?.students, label: t("admin.totalStudents"), icon: Users },
    { value: statsData?.companies, label: t("admin.totalCompanies"), icon: Building2 },
    { value: statsData?.workshops, label: t("admin.totalWorkshops"), icon: GraduationCap },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-primary-50/70 via-white to-white">
        <div className="absolute -start-24 -top-24 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -end-24 top-10 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
        <div className="container-page relative py-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary-50 px-4 py-1.5 text-xs font-bold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {t("landing.heroTagline")}
            </div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
              {t("landing.heroTitle1")}{" "}
              <span className="bg-gradient-to-l from-primary to-accent bg-clip-text text-transparent">
                {t("landing.heroTitle2")}
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted">
              {t("landing.heroText")}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link to="/opportunities">
                  <Search />
                  {t("landing.discoverOpportunities")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
                <Link to="/register">
                  {t("landing.joinNow")}
                  <ArrowLeft className="rtl-flip" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="container-page -mt-6 pb-10">
        <div className="card-base grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1.5 text-center">
              <s.icon className="h-5 w-5 text-primary" />
              <span className="text-2xl font-extrabold text-foreground">{s.value != null ? `${s.value}+` : "…"}</span>
              <span className="text-xs font-medium text-muted">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-14">
        <h2 className="text-center text-2xl font-extrabold text-foreground">{t("landing.howItWorks")}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <div key={f.title} className="card-base relative p-6">
              <span className="absolute end-4 top-4 text-4xl font-extrabold text-slate-100">{i + 1}</span>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Latest opportunities */}
      {!!opps?.data?.length && (
        <section className="bg-slate-50/60 py-14">
          <div className="container-page">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-foreground">{t("landing.latestOpportunities")}</h2>
                <p className="mt-1 text-sm text-muted">{t("landing.featuresSubtitle")}</p>
              </div>
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link to="/opportunities">
                  {t("landing.seeAllOpportunities")}
                  <ArrowLeft className="rtl-flip" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {opps.data.slice(0, 3).map((o) => (
                <OpportunityCard key={o.id} opp={o} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest workshops */}
      {!!workshops?.length && (
        <section className="container-page py-14">
          <div className="mb-8">
            <h2 className="text-2xl font-extrabold text-foreground">{t("landing.latestWorkshops")}</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {workshops.slice(0, 3).map((w) => (
              <WorkshopCard key={w.id} workshop={w} />
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-page pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-primary via-primary-dark to-primary-dark px-6 py-14 text-center text-white">
          <div className="absolute -start-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <h2 className="text-3xl font-extrabold text-accent">{t("landing.ctaTitle")}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/80">{t("landing.ctaText")}</p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary" className="w-full bg-white text-primary hover:bg-slate-50 sm:w-auto">
              <Link to="/register">{t("landing.joinNow")}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="accent"
              className="w-full border-transparent sm:w-auto"
            >
              <Link to="/opportunities">{t("landing.discoverOpportunities")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}