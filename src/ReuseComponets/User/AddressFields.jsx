/* eslint-disable react/prop-types */
import { Field } from "formik";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DialogFooter } from "@/components/ui/dialog";

// [name, label, extra input props, full width]
const FIELDS = [
  ["name", "Full name", { autoComplete: "name" }],
  ["phone", "Mobile number", { type: "tel", inputMode: "numeric", maxLength: 10, autoComplete: "tel-national" }],
  ["address", "Address (house, street, area)", { autoComplete: "street-address" }, true],
  ["city", "City", { autoComplete: "address-level2" }],
  ["district", "District", {}],
  ["state", "State", { autoComplete: "address-level1" }],
  ["pincode", "Pincode", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" }],
  ["landmark", "Landmark (optional)", {}],
  ["alternatePhone", "Alternate number (optional)", { type: "tel", inputMode: "numeric", maxLength: 10 }],
];

// The address form fields (inside a Formik form): one column on phones, two
// from small tablets up.
export function AddressFields({ errors, touched, idPrefix }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {FIELDS.map(([name, label, inputProps, wide]) => {
        const id = `${idPrefix}-${name}`;
        const error = touched[name] && errors[name];
        return (
          <div key={name} className={cn("space-y-1.5", wide && "sm:col-span-2")}>
            <Label htmlFor={id}>{label}</Label>
            <Field
              as={Input}
              id={id}
              name={name}
              className="h-10"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
              {...inputProps}
            />
            {error && (
              <p id={`${id}-error`} className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function AddressFormFooter({ isSubmitting, onCancel, submitLabel, pendingLabel }) {
  return (
    <DialogFooter className="gap-2 pt-2 sm:gap-0">
      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={onCancel}
        disabled={isSubmitting}
      >
        Cancel
      </Button>
      <Button type="submit" className="rounded-full sm:ml-2" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {isSubmitting ? pendingLabel : submitLabel}
      </Button>
    </DialogFooter>
  );
}
