/* eslint-disable react/prop-types */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/axiosConfig";
import { loadRazorpay } from "./loadRazorpay";

// "Pay now" for an order whose payment failed. The Razorpay script loads on
// the first click (shared with every other payment button), not on mount, so
// a list of orders doesn't load it once per order.
const RetryPayment = ({ userInfo, amount, buttonName, orderId, onPaid }) => {
  const [opening, setOpening] = useState(false);

  const handlePayment = async () => {
    if (opening) return;
    setOpening(true);
    try {
      const Razorpay = await loadRazorpay();
      const options = {
        key: import.meta.env.VITE_RAZORPAY_API_KEY,
        amount: amount * 100,
        currency: "INR",
        name: "",
        description: "",
        order_id: "",
        handler: async (response) => {
          if (!response.razorpay_payment_id) return;
          try {
            await axiosInstance.post("/users/order/retry", {
              orderId,
              status: "Paid",
            });
            toast.success("Payment completed successfully.");
            onPaid?.();
          } catch (err) {
            console.error("Payment went through but the order wasn't updated:", err);
            toast.error("Payment received, but we couldn't update your order. Please contact us.");
          }
        },
        prefill: {
          name: userInfo?.name,
          email: userInfo?.email,
          contact: "7736417357",
        },
        theme: {
          color: "#F37254",
        },
      };
      new Razorpay(options).open();
    } catch (error) {
      console.error("Couldn't open Razorpay:", error);
      toast.error("Couldn't open the payment window. Please try again.");
    } finally {
      setOpening(false);
    }
  };

  return (
    <div>
      <Button
        variant="default"
        className="bg-green-600 hover:bg-green-700 text-white"
        onClick={handlePayment}
        disabled={opening}
      >
        {opening && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {buttonName}
      </Button>
    </div>
  );
};

export default RetryPayment;
