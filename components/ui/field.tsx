import * as React from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
}

function FormField({ label, required, error, hint, children, className, ...props }: FormFieldProps) {
  return (
    <div className={cn("space-y-1", className)} {...props}>
      {label && (
        <Label>
          {label}
          {required && <span className="ms-0.5 text-danger">*</span>}
        </Label>
      )}
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-danger">{message}</p>;
}

export { FormField, FieldError };