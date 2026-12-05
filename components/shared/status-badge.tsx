import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import {
  APPLICATION_STATUS,
  OPPORTUNITY_STATUS,
  PROFILE_STATUS,
  WORKSHOP_STATUS,
} from "@/lib/constants";

export type StatusKind = "application" | "opportunity" | "workshop" | "profile";

type StatusMeta = { labelAr: string; labelFr: string; color: string };

const PAYMENT_STATUS: Record<string, StatusMeta> = {
  paid: { labelAr: "مدفوع", labelFr: "Payé", color: "success" },
  pending: { labelAr: "قيد الانتظار", labelFr: "En attente", color: "warning" },
  refunded: { labelAr: "مسترجع", labelFr: "Remboursé", color: "muted" },
  failed: { labelAr: "فشل", labelFr: "Échoué", color: "danger" },
};

const maps: Record<StatusKind, Record<string, StatusMeta>> = {
  application: APPLICATION_STATUS as unknown as Record<string, StatusMeta>,
  opportunity: OPPORTUNITY_STATUS as unknown as Record<string, StatusMeta>,
  workshop: WORKSHOP_STATUS as unknown as Record<string, StatusMeta>,
  profile: PROFILE_STATUS as unknown as Record<string, StatusMeta>,
};

function variantOf(color: string) {
  if (color === "success") return "success";
  if (color === "danger") return "danger";
  if (color === "warning") return "warning";
  if (color === "info") return "info";
  return "muted";
}

export function StatusBadge({ kind, status }: { kind: StatusKind | "payment"; status: string }) {
  const { i18n } = useTranslation();
  const locale = i18n.language === "fr" ? "fr" : "ar";

  const meta =
    kind === "payment" ? PAYMENT_STATUS[status] : maps[kind as StatusKind]?.[status];

  if (!meta) return <Badge variant="muted">{status}</Badge>;

  return (
    <Badge variant={variantOf(meta.color) as "success"}>
      {locale === "ar" ? meta.labelAr : meta.labelFr}
    </Badge>
  );
}

export function TypeBadge({ type }: { type: string }) {
  const { t } = useTranslation();
  if (type === "internship") return <Badge variant="info">{t("opp.internship")}</Badge>;
  return <Badge variant="accent">{t("opp.job")}</Badge>;
}