import { useState } from "react";
import { useTranslation } from "react-i18next";
import { UploadCloud, FileText, X } from "lucide-react";
import { supabase, storageUrl } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export interface UploadedFile {
  path: string;
  name: string;
  url: string;
  mime: string;
}

export function FileUpload({
  bucket,
  folder,
  accept = ".pdf,.jpg,.jpeg,.png",
  maxSizeMb = 5,
  onUploaded,
  value,
  className,
  label,
}: {
  bucket: string;
  folder: string;
  accept?: string;
  maxSizeMb?: number;
  onUploaded?: (file: UploadedFile | null) => void;
  value?: UploadedFile | null;
  className?: string;
  label?: string;
}) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    if (file.size > maxSizeMb * 1024 * 1024) {
      setError(t("opp.uploadHint"));
      return;
    }
    setUploading(true);
    try {
      const uid = (await supabase.auth.getUser()).data.user?.id;
      if (!uid) throw new Error("not authed");
      const path = `${folder}/${uid}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, {
        contentType: file.type,
        upsert: true,
      });
      if (upErr) {
        if (upErr.message.includes("new row violates")) {
          setError("لا تملك صلاحية الرفع في هذا المجلد.");
        }
        setError(upErr.message);
        return;
      }
      const uploaded: UploadedFile = {
        path,
        name: file.name,
        url: storageUrl(path) ?? "",
        mime: file.type || "application/octet-stream",
      };
      onUploaded?.(uploaded);
    } catch {
      setError(t("common.error"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      {value ? (
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <FileText className="h-5 w-5 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{value.name}</p>
            <a
              href={value.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-primary hover:underline"
            >
              {t("common.view")}
            </a>
          </div>
          <button
            type="button"
            onClick={() => onUploaded?.(null)}
            className="rounded-md p-1 text-muted transition hover:bg-danger-light hover:text-danger"
            aria-label={t("common.close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/60 px-4 py-6 text-center transition hover:border-primary/50 hover:bg-primary-50/50",
            uploading && "pointer-events-none opacity-60"
          )}
        >
          {uploading ? (
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          ) : (
            <UploadCloud className="h-6 w-6 text-muted" />
          )}
          <span className="text-sm font-medium text-muted">{label || t("opp.uploadHint")}</span>
          <input
            type="file"
            className="hidden"
            accept={accept}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}