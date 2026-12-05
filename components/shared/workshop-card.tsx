import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CalendarDays, Clock, Users, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getWorkshopPricing } from "@/lib/workshop-pricing";
import { formatDate } from "@/lib/utils";

export function WorkshopCard({
  workshop,
  registered,
  seatsLeft,
}: {
  workshop: any;
  registered?: boolean;
  seatsLeft?: number;
}) {
  const { t, i18n } = useTranslation();
  const fr = i18n.language === "fr";
  const title = fr ? workshop.title_fr || workshop.title_ar : workshop.title_ar;
  const teacher = workshop.teachers?.profiles;
  const pricing = getWorkshopPricing(workshop);

  return (
    <div className="card-base flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-pop">
      <div className="relative h-36 bg-gradient-to-l from-primary to-primary-dark">
        {workshop.cover_image_url ? (
          <img src={workshop.cover_image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-4xl">🎓</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        <div className="absolute bottom-3 start-3 flex flex-wrap items-center gap-2">
          {pricing.isFree ? (
            <Badge className="bg-white/90 text-success">{t("workshop.free")}</Badge>
          ) : pricing.isOffer ? (
            <Badge className="bg-white/90 text-accent-dark">{t("workshop.offer")}</Badge>
          ) : (
            <Badge className="bg-white/90 text-accent-dark">
              {t("workshop.price")}: {pricing.price} DZD
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <Link to={`/workshops/${workshop.id}`}>
          <h3 className="line-clamp-2 text-base font-bold text-foreground hover:text-primary">{title}</h3>
        </Link>
        <p className="mt-1 text-xs text-muted">
          {teacher ? `${t("workshop.instructor")}: ${teacher.first_name_ar || ""} ${teacher.last_name_ar || ""}` : "—"}
        </p>

        <div className="mt-3 space-y-1.5 text-xs text-muted">
          <div className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>
              {workshop.date ? formatDate(workshop.date, i18n.language) : "—"}
              {workshop.start_time ? ` • ${workshop.start_time.slice(0, 5)}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {workshop.duration_minutes ? `${workshop.duration_minutes} ${t("common.minutes")}` : "—"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span>
              {seatsLeft != null ? t("workshop.seatsLeft", { count: seatsLeft }) : `${workshop.capacity} ${t("workshop.capacity")}`}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-slate-50 pt-4">
          <Button asChild size="sm" variant="outline" className="flex-1">
            <Link to={`/workshops/${workshop.id}`}>
              {registered ? t("workshop.registeredLabel") : t("workshop.register")}
            </Link>
          </Button>
          {workshop.status === "published" && workshop.meeting_link && (
            <Button asChild size="sm" variant="ghost">
              <a href={workshop.meeting_link} target="_blank" rel="noreferrer">
                <Video />
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}