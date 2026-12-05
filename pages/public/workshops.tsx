import { useTranslation } from "react-i18next";
import { GraduationCap } from "lucide-react";
import { WorkshopCard } from "@/components/shared/workshop-card";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { useWorkshops } from "@/hooks/use-workshops";

export default function Workshops() {
  const { t } = useTranslation();
  const { data, isLoading } = useWorkshops("published");

  return (
    <div className="container-page py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">{t("nav.workshops")}</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">{t("landing.step4Text")}</p>
      </div>

      {isLoading ? (
        <LoadingScreen />
      ) : data?.length ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.map((w) => {
            const regs = (w as any).registrations_count ?? 0;
            return (
              <WorkshopCard
                key={w.id}
                workshop={w}
                seatsLeft={Math.max(0, w.capacity - regs)}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<GraduationCap className="h-6 w-6" />}
          title={t("dash.noWorkshops")}
        />
      )}
    </div>
  );
}