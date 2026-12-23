/* eslint-disable react/prop-types */
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { Check } from "lucide-react";
import { FieldError } from "./FormField";
import { cn } from "@/lib/utils";

// Light swatches need a dark tick and a visible border.
const LIGHT_SWATCHES = new Set([
  "White",
  "Off-White",
  "Beige",
  "Sky Blue",
  "Pink",
  "Lavender",
  "Yellow",
  "Sage",
  "Grey",
]);

// Pick one of a few options, shown as buttons (a radio group: arrow keys move
// between options). variant "chip" shows label (+ optional hint); "swatch"
// shows colour dots, with `swatch` on each option. On error, the first option
// gets data-invalid so the form can focus it.
export default function ChoiceChips({
  id,
  label,
  required = false,
  hint,
  error,
  options,
  value,
  onChange,
  variant = "chip",
  className,
}) {
  const labelId = `${id}-label`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const selected = options.find((option) => option.value === value);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span id={labelId} className="text-sm font-medium leading-none">
          {label}
          {required && (
            <span className="ml-0.5 text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </span>
        {variant === "swatch" && (
          <span className="text-sm text-muted-foreground" aria-hidden="true">
            {selected?.label ?? "None selected"}
          </span>
        )}
      </div>

      <RadioGroupPrimitive.Root
        value={value ?? ""}
        onValueChange={onChange}
        aria-labelledby={labelId}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        aria-required={required || undefined}
        className={cn(
          "flex flex-wrap",
          variant === "swatch" ? "gap-2.5" : "gap-2"
        )}
      >
        {options.map((option, index) =>
          variant === "swatch" ? (
            <RadioGroupPrimitive.Item
              key={option.value}
              value={option.value}
              aria-label={option.label}
              title={option.label}
              data-invalid={error && index === 0 ? "true" : undefined}
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-transform",
                "hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                "data-[state=checked]:ring-2 data-[state=checked]:ring-primary data-[state=checked]:ring-offset-2",
                LIGHT_SWATCHES.has(option.value) ? "border-border" : "border-transparent",
                error && "border-destructive"
              )}
              style={{ background: option.swatch }}
            >
              <RadioGroupPrimitive.Indicator>
                <Check
                  className={cn(
                    "h-4 w-4",
                    LIGHT_SWATCHES.has(option.value) ? "text-foreground" : "text-white"
                  )}
                  strokeWidth={3}
                  aria-hidden="true"
                />
              </RadioGroupPrimitive.Indicator>
            </RadioGroupPrimitive.Item>
          ) : (
            <RadioGroupPrimitive.Item
              key={option.value}
              value={option.value}
              data-invalid={error && index === 0 ? "true" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center rounded-md border bg-background px-3 text-sm font-medium transition-colors",
                "hover:bg-accent hover:text-accent-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
                option.hint && "flex-col items-start justify-center py-1.5 text-left",
                error && "border-destructive"
              )}
            >
              <span>{option.label}</span>
              {option.hint && (
                <span className="text-xs font-normal opacity-70">{option.hint}</span>
              )}
            </RadioGroupPrimitive.Item>
          )
        )}
      </RadioGroupPrimitive.Root>

      {hint && !error && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
