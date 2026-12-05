import { useTranslation } from "react-i18next";
import { GraduationCap } from "lucide-react";
import { WorkshopCard } from "@/components/shared/workshop-card";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingScreen } from "@/components/shared/loading-screen";

import { useAuth } from "@/hooks/use-auth";
import { useMyRegistrations, useWorkshops } from "@/hooks/use-workshops";

export default function StudentWorkshops() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const studentId = profile?.id;
  const { data: registrations } = useMyRegistrations(studentId);
  const { data: workshops, isLoading } = useWorkshops("published");

  const registeredIds = new Set((registrations || []).map((r) => r.workshop_id));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{t("nav.workshops")}</h1>

      {isLoading ? (
        <LoadingScreen />
      ) : workshops?.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {workshops.map((w) => (
            <WorkshopCard key={w.id} workshop={w} registered={registeredIds.has(w.id)} />
          ))}
        </div>
      ) : (
        <EmptyState icon={<GraduationCap className="h-6 w-6" />} title={t("dash.noWorkshops")} />
      )}
    </div>
  );
}