/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/axiosConfig";
import { loadRazorpay } from "./loadRazorpay";

const RazorpayX = ({
  handlePlaceOrder,
  name,
  email,
  amount,
  buttonName,
  selectedAddress,
  selectedPaymentMethod,
  items,
  disabled = false,
  className,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  // This button shows only once Razorpay is chosen: start loading the script
  // now so the payment window opens without a wait. Loaded once per visit.
  useEffect(() => {
    loadRazorpay().catch(() => {});
  }, []);

  const checkStockAvailability = async () => {
    try {
      const response = await axiosInstance.post("/users/check-stock", {
        order_items: items.map((item) => ({
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
        })),
      });
      return response.data.success;
    } catch (error) {
      notify.error(error.response?.data?.message || "Failed to check stock availability");
      return false;
    }
  };

  const handlePayment = async () => {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const isStockAvailable = await checkStockAvailability();
      if (!isStockAvailable) return;

      const Razorpay = await loadRazorpay();
      const options = {
        key: import.meta.env.VITE_RAZORPAY_API_KEY,
        amount: amount * 100,
        currency: "INR",
        name: "",
        description: "",
        order_id: "",
        handler: async (response) => {
          try {
            if (response.razorpay_payment_id) {
              await handlePlaceOrder("Paid");
            }
          } catch (err) {
            console.error("Payment successful but order placement failed:", err);
            notify.error("Payment successful, but order placement failed.");
          }
        },
        prefill: {
          name: name,
          email: email,
          contact: "7736417357",
        },
        theme: {
          color: "#F37254",
        },
        modal: {
          ondismiss: async () => {
            await handlePlaceOrder("Failed");
          },
        },
      };

      new Razorpay(options).open();
    } catch (error) {
      notify.error("Failed to initialize payment");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      className={cn("h-11 w-full rounded-full text-[15px]", className)}
      onClick={handlePayment}
      disabled={!selectedAddress || !selectedPaymentMethod || isLoading || disabled}
    >
      {isLoading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          Checking availability…
        </>
      ) : (
        buttonName
      )}
    </Button>
  );
};

export default RazorpayX;
