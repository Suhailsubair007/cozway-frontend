/* eslint-disable react/prop-types */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import axiosInstance from "@/config/axiosConfig";
import { payWithRazorpay } from "./razorpayCheckout";

// "Pay now" for a Razorpay order that isn't paid yet. The server says what
// to pay (the order's own Razorpay order and amount) and confirms the payment
// with Razorpay; onPaid(order) gets the updated order. The Razorpay script
// loads on the first click, not on mount, so a list of orders doesn't load it
// once per order.
const RetryPayment = ({ buttonName, orderId, onPaid, className }) => {
  const [busy, setBusy] = useState(false);

  const handlePayment = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await axiosInstance.post(`/users/payments/razorpay/order/${orderId}`);
      const result = await payWithRazorpay(data.payment);
      if (result.status === "paid") {
        notify.success("Payment received. Your order is confirmed.");
        onPaid?.(result.data.order);
      } else if (result.status === "pending") {
        notify.info("We're confirming your payment with Razorpay. Your order will update in a moment.");
        onPaid?.();
      } else if (result.status === "failed") {
        notify.error("The payment failed. No money was taken.");
      }
    } catch (error) {
      console.error("Couldn't start the payment:", error);
      notify.error(error.response?.data?.message ?? "Couldn't open the payment window. Please try again.");
      // e.g. it was paid or cancelled meanwhile: show where it stands now.
      if (error.response?.status === 409) onPaid?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button className={cn("h-9 rounded-full px-4", className)} onClick={handlePayment} disabled={busy}>
      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
      {buttonName}
    </Button>
  );
};

export default RetryPayment;
