/* eslint-disable react/prop-types */
import { useMemo } from "react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { CouponFormDialog } from "./AdminCouponModal";
import { toStoreDateInput } from "../../utils/storeDate";

// Only the form fields, with nulls as "" and the date as the YYYY-MM-DD a
// date input needs (the India day the coupon ends on).
const toFormData = (coupon) => ({
  code: coupon?.code ?? "",
  description: coupon?.description ?? "",
  discount_type: coupon?.discount_type ?? "percentage",
  discount_value: coupon?.discount_value ?? "",
  min_purchase_amount: coupon?.min_purchase_amount ?? "",
  max_discount_amount: coupon?.max_discount_amount ?? "",
  expiration_date: toStoreDateInput(coupon?.expiration_date),
  usage_limit: coupon?.usage_limit ?? "",
});

// Edit dialog. `coupon` is the full record from the coupons list (the list
// endpoint returns every field), so the form opens already filled in, with
// no empty-form flash while a second request loads.
export default function AdminEditCouponModal({
  isOpen,
  onClose,
  onCouponEdited,
  coupon,
}) {
  const initialValues = useMemo(() => toFormData(coupon), [coupon]);

  const handleSubmit = async (values) => {
    if (!coupon?._id) return;
    try {
      await axiosInstance.put(`/admin/coupen/${coupon._id}`, values);
      notify.success(`Coupon ${values.code} updated`);
      onCouponEdited();
      onClose();
    } catch (error) {
      console.error(error);
      notify.error(error.response?.data?.message || "Couldn't update the coupon. Try again.");
    }
  };

  return (
    <CouponFormDialog
      open={isOpen && Boolean(coupon)}
      onOpenChange={(open) => !open && onClose()}
      title={coupon ? `Edit coupon ${coupon.code}` : "Edit coupon"}
      description="Changes apply to orders placed after you save."
      initialValues={initialValues}
      submitLabel="Save changes"
      submittingLabel="Saving…"
      onSubmit={handleSubmit}
      idPrefix="coupon-edit"
    />
  );
}
