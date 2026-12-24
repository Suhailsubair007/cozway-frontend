/* eslint-disable react/prop-types */
import { useSelector } from "react-redux";
import { Formik, Form, useField } from "formik";
import * as Yup from "yup";
import { Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

// The same rules as the Address model: a 10-digit phone, a 6-digit pincode,
// landmark and alternate phone optional.
const required = (message) => Yup.string().trim().required(message);
const schema = Yup.object({
  name: required("Enter the full name"),
  phone: required("Enter a mobile number").matches(/^\d{10}$/, "Enter a 10-digit mobile number"),
  alternatePhone: Yup.string().matches(/^\d{10}$/, {
    message: "Enter a 10-digit mobile number",
    excludeEmptyString: true,
  }),
  pincode: required("Enter a pincode").matches(/^\d{6}$/, "Enter a 6-digit pincode"),
  city: required("Enter the city or town"),
  address: required("Enter the house number, building and street"),
  landmark: Yup.string(),
  district: required("Enter the district"),
  state: required("Choose a state"),
});

const initialValues = {
  name: "",
  phone: "",
  alternatePhone: "",
  pincode: "",
  city: "",
  address: "",
  landmark: "",
  district: "",
  state: "",
};

function FieldLabel({ htmlFor, optional, children }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
      {children}
      {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
    </label>
  );
}

function FieldMessage({ id, error, hint }) {
  if (error) {
    return (
      <p id={id} className="mt-1.5 text-xs text-destructive">
        {error}
      </p>
    );
  }
  return hint ? (
    <p id={id} className="mt-1.5 text-xs text-muted-foreground">
      {hint}
    </p>
  ) : null;
}

// A labelled text box. `digits` keeps it to numbers only (phone, pincode);
// `prefix` shows fixed text inside it, like +91.
function TextField({ name, label, optional, hint, prefix, digits, className, ...props }) {
  const [field, meta, helpers] = useField(name);
  const id = `new-address-${name}`;
  const error = meta.touched && meta.error;
  const messageId = error || hint ? `${id}-message` : undefined;

  return (
    <div className={className}>
      <FieldLabel htmlFor={id} optional={optional}>
        {label}
      </FieldLabel>
      <div className="relative mt-1.5">
        {prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r pl-3 pr-2.5 text-sm text-muted-foreground">
            {prefix}
          </span>
        )}
        <Input
          id={id}
          {...field}
          {...props}
          onChange={
            digits
              ? (event) => helpers.setValue(event.target.value.replace(/\D/g, ""))
              : field.onChange
          }
          inputMode={digits ? "numeric" : props.inputMode}
          aria-invalid={Boolean(error)}
          aria-describedby={messageId}
          className={cn(
            "h-10 rounded-lg",
            prefix && "pl-14",
            error && "border-destructive focus-visible:ring-destructive"
          )}
        />
      </div>
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  );
}

function StateField({ className }) {
  const [field, meta] = useField("state");
  const id = "new-address-state";
  const error = meta.touched && meta.error;

  return (
    <div className={className}>
      <FieldLabel htmlFor={id}>State</FieldLabel>
      <select
        id={id}
        {...field}
        autoComplete="address-level1"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-message` : undefined}
        className={cn(
          "mt-1.5 flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          !field.value && "text-muted-foreground",
          error && "border-destructive focus-visible:ring-destructive"
        )}
      >
        <option value="" disabled>
          Select state
        </option>
        {STATES.map((state) => (
          <option key={state} value={state} className="text-foreground">
            {state}
          </option>
        ))}
      </select>
      <FieldMessage id={`${id}-message`} error={error} />
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {children}
    </h3>
  );
}

function AddAddressModal({ isOpen, onClose, onAdd }) {
  const userId = useSelector((state) => state.user.userInfo.id);

  const handleSubmit = async (values, { setSubmitting }) => {
    const trimmed = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, value.trim()])
    );
    try {
      const response = await axiosInstance.post("/users/addresses", { ...trimmed, user: userId });
      // The whole saved address, so the page can show it and order with it.
      onAdd(response.data.address);
      notify.success("Address saved");
      onClose();
    } catch (error) {
      console.error("Error adding address:", error);
      notify.error(error.response?.data?.message || "Couldn't save the address. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-w-xl flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:rounded-2xl">
        <DialogHeader className="border-b px-6 py-4 text-left">
          <DialogTitle className="text-base font-semibold">Add a new address</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            We&apos;ll deliver your order to this address.
          </DialogDescription>
        </DialogHeader>

        <Formik initialValues={initialValues} validationSchema={schema} onSubmit={handleSubmit}>
          {({ isSubmitting }) => (
            <Form noValidate className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
                <section className="space-y-4">
                  <SectionTitle>Contact details</SectionTitle>
                  <TextField name="name" label="Full name" autoComplete="name" />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                      name="phone"
                      label="Mobile number"
                      prefix="+91"
                      digits
                      maxLength={10}
                      type="tel"
                      autoComplete="tel-national"
                      hint="For delivery updates"
                    />
                    <TextField
                      name="alternatePhone"
                      label="Alternate mobile"
                      optional
                      prefix="+91"
                      digits
                      maxLength={10}
                      type="tel"
                      autoComplete="off"
                    />
                  </div>
                </section>

                <section className="space-y-4 border-t pt-5">
                  <SectionTitle>Address</SectionTitle>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                      name="pincode"
                      label="Pincode"
                      digits
                      maxLength={6}
                      autoComplete="postal-code"
                    />
                    <TextField name="city" label="City / Town" autoComplete="address-level2" />
                  </div>
                  <TextField
                    name="address"
                    label="House no., building, street, area"
                    autoComplete="street-address"
                  />
                  <TextField
                    name="landmark"
                    label="Landmark"
                    optional
                    placeholder="E.g. near Apollo Hospital"
                    autoComplete="off"
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField name="district" label="District" autoComplete="off" />
                    <StateField />
                  </div>
                </section>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t bg-neutral-50 px-6 py-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 rounded-full px-5"
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button type="submit" className="h-10 rounded-full px-6" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving…
                    </>
                  ) : (
                    "Save address"
                  )}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}

export default AddAddressModal;
