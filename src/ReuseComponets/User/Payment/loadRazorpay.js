// Loads Razorpay's checkout script once, the first time a payment needs it,
// and shares that one load between every button on the page. A failed load
// is forgotten, so the next click tries again.
const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let loading = null;

export function loadRazorpay() {
  if (typeof window !== "undefined" && window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () =>
        window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay unavailable"));
      script.onerror = () => reject(new Error("Couldn't load Razorpay"));
      document.body.appendChild(script);
    }).catch((error) => {
      loading = null;
      throw error;
    });
  }
  return loading;
}
