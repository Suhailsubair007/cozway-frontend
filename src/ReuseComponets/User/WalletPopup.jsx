/* eslint-disable react/prop-types */
import { Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MAX_AMOUNT = 1000;

const validationSchema = Yup.object({
  amount: Yup.number()
    .typeError("Enter an amount")
    .required("Enter an amount")
    .integer("Enter a whole amount")
    .min(1, "Enter at least ₹1")
    .max(MAX_AMOUNT, "You can add up to ₹1,000 at a time"),
});

// Add money to the wallet. onAddFunds(amount) starts the Razorpay payment and
// closes the dialog before Razorpay opens; the button shows progress until then.
export default function WalletPopup({ isOpen, onClose, onAddFunds }) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Add money</DialogTitle>
          <DialogDescription>
            Pay with UPI, card or net banking through Razorpay. Up to ₹1,000 at a time.
          </DialogDescription>
        </DialogHeader>
        {/* The dialog unmounts its content when closed, so the amount starts empty each time. */}
        <Formik
          initialValues={{ amount: "" }}
          validationSchema={validationSchema}
          onSubmit={({ amount }) => onAddFunds(Number(amount))}
        >
          {({ errors, touched, isSubmitting }) => (
            <Form noValidate className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="wallet-amount">Amount (₹)</Label>
                <Field
                  as={Input}
                  id="wallet-amount"
                  name="amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_AMOUNT}
                  placeholder="500"
                  autoFocus
                  className="h-11"
                  aria-invalid={Boolean(errors.amount && touched.amount)}
                  aria-describedby={errors.amount && touched.amount ? "wallet-amount-error" : undefined}
                />
                {errors.amount && touched.amount && (
                  <p id="wallet-amount-error" className="text-sm text-destructive">
                    {errors.amount}
                  </p>
                )}
              </div>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={onClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" className="rounded-full sm:ml-2" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                  {isSubmitting ? "Starting payment…" : "Continue to pay"}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
