/* eslint-disable react/prop-types */
import { cloneElement, isValidElement } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Error text under a field: one size and colour everywhere, announced to
// screen readers. Renders nothing when there is no error.
export function FieldError({ id, children, className }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={cn("text-sm font-medium text-destructive", className)}>
      {children}
    </p>
  );
}

// Label + control + hint + error, wired together for accessibility: clicking
// the label focuses the control, and the control points at its hint and error.
// The child must be a single input-like element (Input, Textarea,
// SelectTrigger…); it receives id, aria-invalid and aria-describedby.
export default function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className,
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id ?? id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
        className: cn(
          children.props.className,
          error && "border-destructive focus-visible:ring-destructive"
        ),
      })
    : children;

  return (
    <div className={cn("space-y-2", className)}>
      {label && (
        <Label htmlFor={id}>
          {label}
          {required && (
            <span className="ml-0.5 text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </Label>
      )}
      {control}
      {hint && !error && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
