import axiosInstance from "@/config/axiosConfig";
import { loadRazorpay } from "./loadRazorpay";

// Opens Razorpay Checkout for a payment the server started (placing an order
// with Razorpay, "Pay now", or adding money to the wallet). `checkout` is the
// server's `payment` object: the Razorpay order to pay, its amount and the
// prefill. The browser never decides a payment went through: it only passes
// Razorpay's signed response to the server, which checks it with Razorpay.
//
// Resolves with
//   { status: "paid", data }     confirmed; data.order or data.wallet is updated
//   { status: "pending", data? } paid, not confirmed yet: the server finishes
//                                it (Razorpay's webhook). Don't ask to pay again.
//   { status: "failed", data }
//   { status: "dismissed" }      closed without paying
export async function payWithRazorpay(checkout) {
  const Razorpay = await loadRazorpay();

  return new Promise((resolve) => {
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      resolve(result);
    };

    const razorpay = new Razorpay({
      key: checkout.key,
      order_id: checkout.order_id,
      amount: checkout.amount,
      currency: checkout.currency,
      name: checkout.name,
      description: checkout.description,
      prefill: checkout.prefill,
      theme: { color: "#F37254" },
      // A failed attempt stays in Checkout, which offers to try again.
      handler: async (response) => {
        try {
          const { data } = await axiosInstance.post("/users/payments/razorpay/verify", {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          finish({ status: data.status, data });
        } catch (error) {
          console.error("Couldn't confirm the payment:", error);
          finish({ status: "pending" });
        }
      },
      modal: {
        ondismiss: () => finish({ status: "dismissed" }),
      },
    });
    razorpay.open();
  });
}
