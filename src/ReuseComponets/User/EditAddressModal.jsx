/* eslint-disable react/prop-types */
import { Form, Formik } from "formik";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { addressValidationSchema } from "../../utils/Validations";
import { AddressFields, AddressFormFooter } from "./AddressFields";

const EDITABLE_FIELDS = [
  "name",
  "phone",
  "address",
  "district",
  "state",
  "city",
  "pincode",
  "alternatePhone",
  "landmark",
];

// Edits an address the Addresses tab already has, so the form opens filled in
// straight away instead of fetching it again.
export default function EditAddressModal({ isOpen, onClose, address, onUpdate }) {
  // Only the editable fields, and never undefined (uncontrolled inputs).
  const initialValues = Object.fromEntries(
    EDITABLE_FIELDS.map((key) => [key, address?.[key] ?? ""])
  );

  const handleSubmit = async (values) => {
    try {
      const response = await axiosInstance.patch(`/users/addresses/${address._id}`, values);
      notify.success("Address updated");
      onUpdate(response.data.address);
      onClose();
    } catch (error) {
      console.error("Error updating address:", error);
      notify.error(error.response?.data?.message ?? "Couldn't update the address. Please try again.");
    }
  };

  return (
    <Dialog open={isOpen && Boolean(address)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Edit address</DialogTitle>
          <DialogDescription>Update the details and save.</DialogDescription>
        </DialogHeader>
        <Formik
          key={address?._id}
          initialValues={initialValues}
          validationSchema={addressValidationSchema}
          onSubmit={handleSubmit}
        >
          {({ errors, touched, isSubmitting }) => (
            <Form noValidate className="space-y-4">
              <AddressFields errors={errors} touched={touched} idPrefix="edit-address" />
              <AddressFormFooter
                isSubmitting={isSubmitting}
                onCancel={onClose}
                submitLabel="Save changes"
                pendingLabel="Saving…"
              />
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
