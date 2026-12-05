import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  title,
  description,
  confirmText,
  variant = "danger",
  loading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmText?: string;
  variant?: "danger" | "default";
  loading?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter className="mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant={variant === "danger" ? "destructive" : "default"}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            loading={loading}
          >
            {confirmText || t("common.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function useConfirm() {
  const [state, setState] = useState<{
    open: boolean;
    title: string;
    description?: string;
    onConfirm: () => void;
  }>({ open: false, title: "", onConfirm: () => {} });

  const confirm = (title: string, description?: string) =>
    new Promise<boolean>((resolve) => {
      setState({
        open: true,
        title,
        description,
        onConfirm: () => {
          resolve(true);
          setState((s) => ({ ...s, open: false }));
        },
      });
    });

  const element = (
    <ConfirmDialog
      open={state.open}
      onOpenChange={(o) => {
        if (!o) {
          setState((s) => ({ ...s, open: false }));
        }
      }}
      onConfirm={state.onConfirm}
      title={state.title}
      description={state.description}
      confirmText={state.title ? undefined : undefined}
    />
  );

  return { confirm, element };
}