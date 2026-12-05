import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FileUpload, type UploadedFile } from "@/components/shared/file-upload";
import { LoadingScreen } from "@/components/shared/loading-screen";
import { StatusBadge } from "@/components/shared/status-badge";
import { useWorkshop, useSaveWorkshop } from "@/hooks/use-workshops";

export default function TeacherWorkshopForm() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const editing = !!id;

  const { data: workshop, isLoading } = useWorkshop(id);
  const save = useSaveWorkshop(id);

  const [titleAr, setTitleAr] = useState("");
  const [titleFr, setTitleFr] = useState("");
  const [desc, setDesc] = useState("");
  const [descFr, setDescFr] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState("60");
  const [price, setPrice] = useState("0");
  const [offerEnabled, setOfferEnabled] = useState(false);
  const [offerPrice, setOfferPrice] = useState("");
  const [offerEnd, setOfferEnd] = useState("");
  const [freeEnabled, setFreeEnabled] = useState(false);
  const [freeUntil, setFreeUntil] = useState("");
  const [capacity, setCapacity] = useState("20");
  const [meetingLink, setMeetingLink] = useState("");
  const [status, setStatus] = useState("draft");
  const [cover, setCover] = useState<UploadedFile | null>(null);

  useEffect(() => {
    if (!workshop) return;
    setTitleAr(workshop.title_ar || "");
    setTitleFr(workshop.title_fr || "");
    setDesc(workshop.description || "");
    setDescFr(workshop.description_fr || "");
    setDate(workshop.date ? workshop.date.slice(0, 10) : "");
    setStartTime(workshop.start_time || "");
    setDuration(String(workshop.duration_minutes ?? 60));
    setPrice(String(workshop.normal_price ?? workshop.price ?? 0));
    setOfferEnabled(Boolean(workshop.offer_ends_at && workshop.normal_price && workshop.normal_price > (workshop.price ?? 0)));
    setOfferPrice(String(workshop.price ?? 0));
    setOfferEnd(workshop.offer_ends_at ? workshop.offer_ends_at.slice(0, 16) : "");
    setFreeEnabled(Boolean(workshop.free_until));
    setFreeUntil(workshop.free_until ? workshop.free_until.slice(0, 16) : "");
    setCapacity(String(workshop.capacity ?? 20));
    setMeetingLink(workshop.meeting_link || "");
    setStatus(workshop.status);
    if (workshop.cover_image_url) {
      setCover({ path: workshop.cover_image_url, name: "cover", url: workshop.cover_image_url, mime: "image/*" });
    }
  }, [workshop]);

  const submit = () => {
    if (!titleAr.trim()) return toast.error(t("form.requiredField"));
    if (!price.trim() || Number(price) <= 0) return toast.error(t("workshop.priceRequired"));

    const basePrice = Number(price) || 0;
    const salePrice = offerEnabled ? Number(offerPrice) || 0 : basePrice;
    const hasOffer = offerEnabled && salePrice > 0 && salePrice < basePrice;

    const current = (status || "draft") as string;
    const nextStatus =
      current === "published" || current === "completed" || current === "cancelled" ? current : "pending";

    save.mutate(
      {
        title_ar: titleAr.trim(),
        title_fr: titleFr.trim() || undefined,
        description: desc,
        description_fr: descFr || undefined,
        cover_image_url: (cover?.url || workshop?.cover_image_url) ?? undefined,
        date: date || undefined,
        start_time: startTime || undefined,
        duration_minutes: Number(duration) || undefined,
        price: hasOffer ? salePrice : basePrice,
        normal_price: basePrice,
        offer_ends_at: hasOffer && offerEnd ? new Date(offerEnd).toISOString() : null,
        free_until: freeEnabled && freeUntil ? new Date(freeUntil).toISOString() : null,
        is_free: false,
        capacity: Number(capacity) || 20,
        meeting_link: meetingLink || undefined,
        status: nextStatus,
      },
      {
        onSuccess: () => {
          toast.success(nextStatus === "pending" ? t("workshop.submittedForReview") : t("common.savedSuccessfully"));
          navigate("/teacher/workshops");
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (isLoading && editing) return <LoadingScreen />;

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
        {editing ? t("workshop.editWorkshopTitle") : t("workshop.newWorkshopTitle")}
      </h1>

      <div className="card-base space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("workshop.titleAr")} *</Label>
            <Input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.titleFr")}</Label>
            <Input value={titleFr} onChange={(e) => setTitleFr(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.descriptionAr")}</Label>
            <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.descriptionFr")}</Label>
            <Textarea rows={3} value={descFr} onChange={(e) => setDescFr(e.target.value)} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>{t("workshop.date")}</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.time")}</Label>
            <Input type="time" dir="ltr" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.duration")} ({t("common.minutes")})</Label>
            <Input type="number" dir="ltr" value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("workshop.priceLabel")} *</Label>
            <Input type="number" dir="ltr" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("workshop.capacity")}</Label>
            <Input type="number" dir="ltr" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t("workshop.offerTitle")}</h3>
              <p className="mt-0.5 text-xs text-muted">{t("workshop.offerHint")}</p>
            </div>
            <Switch checked={offerEnabled} onCheckedChange={setOfferEnabled} />
          </div>
          {offerEnabled && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("workshop.offerPrice")}</Label>
                <Input type="number" dir="ltr" min={0} value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("workshop.offerEndLabel")}</Label>
                <Input type="datetime-local" dir="ltr" value={offerEnd} onChange={(e) => setOfferEnd(e.target.value)} />
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t("workshop.freePeriodTitle")}</h3>
              <p className="mt-0.5 text-xs text-muted">{t("workshop.freePeriodHint")}</p>
            </div>
            <Switch checked={freeEnabled} onCheckedChange={setFreeEnabled} />
          </div>
          {freeEnabled && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("workshop.freeUntilLabel")}</Label>
                <Input type="datetime-local" dir="ltr" value={freeUntil} onChange={(e) => setFreeUntil(e.target.value)} />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label>{t("workshop.meetingLink")}</Label>
          <Input dir="ltr" value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="https://meet.google.com/..." />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">{t("workshop.status")}</h3>
              <p className="mt-0.5 text-xs text-muted">{t("workshop.pendingNote")}</p>
            </div>
            <StatusBadge kind="workshop" status={status} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>{t("workshop.cover")}</Label>
          <FileUpload bucket="workshop-images" folder="covers" accept="image/*" maxSizeMb={3} value={cover} onUploaded={setCover} />
        </div>

        <div className="flex items-center gap-2 border-t border-slate-50 pt-5">
          <Button onClick={submit} loading={save.isPending}>
            <Save />
            {t("common.save")}
          </Button>
          <Button variant="outline" onClick={() => navigate("/teacher/workshops")}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    </div>
  );
}