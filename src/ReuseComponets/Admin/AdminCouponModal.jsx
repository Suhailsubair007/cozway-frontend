/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FormField from "@/ReuseComponets/Admin/common/FormField";
import { validateCouponForm } from "../../utils/Validations";
import { storeToday } from "../../utils/storeDate";

const EMPTY_COUPON_FORM = {
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: "",
  min_purchase_amount: "",
  max_discount_amount: "",
  expiration_date: "",
  usage_limit: "",
};

// Field order on screen: the first invalid one gets focus on submit.
const FIELD_ORDER = [
  "code",
  "description",
  "discount_type",
  "discount_value",
  "min_purchase_amount",
  "max_discount_amount",
  "expiration_date",
  "usage_limit",
];

// The coupon form inside a dialog, shared by "Add coupon" and "Edit coupon".
// - Starts from `initialValues` every time it opens, so nothing carries over.
// - Validates on submit; after that, errors update as the admin types.
// - `onSubmit(values)` returns a promise; the dialog stays open and locked
//   while it runs, and a double click sends one request.
export function CouponFormDialog({
  open,
  onOpenChange,
  title,
  description,
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  idPrefix,
}) {
  const [formData, setFormData] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setFormData(initialValues);
    setErrors({});
    setSubmitted(false);
  }, [open, initialValues]);

  const fieldId = (name) => `${idPrefix}-${name}`;

  const update = (name, value) => {
    const next = { ...formData, [name]: value };
    setFormData(next);
    // After the first submit, errors follow the admin's typing.
    if (submitted) setErrors(validateCouponForm(next));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    // Codes are capital letters and numbers: type "save10", get "SAVE10".
    update(name, name === "code" ? value.toUpperCase() : value);
  };

  const handleOpenChange = (next) => {
    if (submittingRef.current) return;
    onOpenChange(next);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validationErrors = validateCouponForm(formData);
    setErrors(validationErrors);
    setSubmitted(true);

    const firstInvalid = FIELD_ORDER.find((name) => validationErrors[name]);
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const isPercentage = formData.discount_type === "percentage";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form className="grid gap-6" onSubmit={handleSubmit} noValidate>
          <fieldset className="grid gap-4 sm:grid-cols-2" disabled={isSubmitting}>
            <FormField
              id={fieldId("code")}
              label="Coupon code"
              required
              hint="Capital letters and numbers, e.g. SAVE10"
              error={errors.code}
            >
              <Input
                name="code"
                className="font-mono uppercase"
                placeholder="SAVE10"
                autoComplete="off"
                value={formData.code}
                onChange={handleChange}
              />
            </FormField>
            <FormField
              id={fieldId("description")}
              label="Description"
              required
              error={errors.description}
            >
              <Input
                name="description"
                placeholder="e.g. 10% off orders over ₹999"
                value={formData.description}
                onChange={handleChange}
              />
            </FormField>

            {/* Select's root renders no element, so it can wrap the field:
                the label then points at (and opens) the trigger. */}
            <Select
              value={formData.discount_type}
              onValueChange={(value) => update("discount_type", value)}
            >
              <FormField
                id={fieldId("discount_type")}
                label="Discount type"
                required
                error={errors.discount_type}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a discount type" />
                </SelectTrigger>
              </FormField>
              <SelectContent>
                <SelectItem value="percentage">Percentage</SelectItem>
                <SelectItem value="fixed">Fixed amount</SelectItem>
              </SelectContent>
            </Select>
            <FormField
              id={fieldId("discount_value")}
              label={isPercentage ? "Discount (%)" : "Discount amount (₹)"}
              required
              hint={isPercentage ? "Up to 80%" : "Must be less than the minimum purchase"}
              error={errors.discount_value}
            >
              <Input
                name="discount_value"
                type="number"
                inputMode="decimal"
                min="0"
                placeholder={isPercentage ? "10" : "100"}
                value={formData.discount_value}
                onChange={handleChange}
              />
            </FormField>

            <FormField
              id={fieldId("min_purchase_amount")}
              label="Minimum purchase (₹)"
              required
              error={errors.min_purchase_amount}
            >
              <Input
                name="min_purchase_amount"
                type="number"
                inputMode="decimal"
                min="0"
                placeholder="999"
                value={formData.min_purchase_amount}
                onChange={handleChange}
              />
            </FormField>
            <FormField
              id={fieldId("max_discount_amount")}
              label={isPercentage ? "Maximum discount (₹)" : "Maximum discount (₹, optional)"}
              required={isPercentage}
              hint={isPercentage ? "The most a customer can save with this coupon" : undefined}
              error={errors.max_discount_amount}
            >
              <Input
                name="max_discount_amount"
                type="number"
                inputMode="decimal"
                min="0"
                placeholder="500"
                value={formData.max_discount_amount}
                onChange={handleChange}
              />
            </FormField>

            <FormField
              id={fieldId("expiration_date")}
              label="Valid until"
              required
              hint="Works until the end of this day (India time)"
              error={errors.expiration_date}
            >
              <Input
                name="expiration_date"
                type="date"
                min={storeToday()}
                value={formData.expiration_date}
                onChange={handleChange}
              />
            </FormField>
            <FormField
              id={fieldId("usage_limit")}
              label="Uses per customer"
              required
              hint="How many times each customer can use it"
              error={errors.usage_limit}
            >
              <Input
                name="usage_limit"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                placeholder="1"
                value={formData.usage_limit}
                onChange={handleChange}
              />
            </FormField>
          </fieldset>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {isSubmitting ? submittingLabel : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminCouponModal({ isOpen, onClose, onCouponAdded }) {
  const handleSubmit = async (values) => {
    try {
      await axiosInstance.post("/admin/coupon", values);
      notify.success(`Coupon ${values.code} added`);
      onCouponAdded();
      onClose();
    } catch (error) {
      console.error(error);
      notify.error(error.response?.data?.message || "Couldn't add the coupon. Try again.");
    }
  };

  return (
    <CouponFormDialog
      open={isOpen}
      onOpenChange={(open) => !open && onClose()}
      title="Add coupon"
      description="Customers enter the code at checkout."
      initialValues={EMPTY_COUPON_FORM}
      submitLabel="Add coupon"
      submittingLabel="Adding…"
      onSubmit={handleSubmit}
      idPrefix="coupon-add"
    />
  );
}
