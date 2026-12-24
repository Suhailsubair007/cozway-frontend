/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Banknote,
  Check,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Plus,
  ShoppingBag,
  Wallet,
} from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { notifyCountsChanged } from "@/utils/storeEvents";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import AddAddressModal from "./AddNewAddress";
import OrderConfirmationModal from "./OrderConfirmModal";
import { loadRazorpay } from "./Payment/loadRazorpay";
import { payWithRazorpay } from "./Payment/razorpayCheckout";
import { CouponDisplayAtCheckout } from "./CoupenDisplayAtCheckout";
import { CheckoutSkeleton } from "./CheckoutSkeleton";
import EmptyState from "./EmptyState";
import { finalPrice, formatPrice } from "./shop/productDisplay";

const SHIPPING = 0;

const PAYMENT_METHODS = [
  {
    value: "Cash on Delivery",
    label: "Cash on delivery",
    description: "Pay when your order arrives",
    icon: Banknote,
  },
  {
    value: "Wallet",
    label: "Wallet",
    description: "Pay from your wallet balance",
    icon: Wallet,
  },
  {
    value: "RazorPay",
    label: "Razorpay",
    description: "UPI, cards and net banking",
    icon: CreditCard,
  },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

// A selectable card for an address or a payment method.
const optionCard = (selected) =>
  cn(
    "flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors hover:border-foreground/40",
    selected && "border-foreground bg-neutral-50 ring-1 ring-foreground hover:border-foreground"
  );

const plural = (count, word) => `${count} ${count === 1 ? word : `${word}s`}`;

// Price of one unit after the product's offer (same rule as the cart).
const unitPrice = (item) =>
  finalPrice({ offerPrice: item.offerPrice ?? item.price, offer: item.productId?.offer });

// A checkout item in the shape the page shows.
const toLine = (item) => {
  const unit = unitPrice(item);
  return {
    id: item._id,
    productId: item.productId._id,
    name: item.productId.name,
    image: item.productId.images?.[0],
    size: item.size,
    quantity: item.quantity,
    unit,
    listPrice: Math.max(Number(item.price) || 0, unit),
  };
};

function StepHeading({ id, step, done, children }) {
  return (
    <h2 id={id} className="flex items-center gap-2.5 text-base font-semibold text-foreground">
      <span
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
          done ? "bg-foreground text-background" : "bg-neutral-100 text-foreground"
        )}
        aria-hidden="true"
      >
        {done ? <Check className="h-3.5 w-3.5" /> : step}
      </span>
      {children}
    </h2>
  );
}

function AddressSection({ addresses, selected, onSelect, onAdd }) {
  return (
    <section aria-labelledby="address-heading">
      <StepHeading id="address-heading" step={1} done={Boolean(selected)}>
        Delivery address
      </StepHeading>

      {addresses.length > 0 ? (
        <>
          <RadioGroup
            value={selected}
            onValueChange={onSelect}
            aria-labelledby="address-heading"
            className="mt-4 grid gap-3 sm:grid-cols-2"
          >
            {addresses.map((address) => {
              const id = `address-${address._id}`;
              const place = [address.city, address.district, address.state]
                .filter(Boolean)
                .join(", ");
              return (
                <label key={address._id} htmlFor={id} className={optionCard(selected === address._id)}>
                  <RadioGroupItem value={address._id} id={id} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 text-sm">
                    <p className="font-medium text-foreground">{address.name}</p>
                    <p className="mt-1 text-muted-foreground">
                      {address.address}
                      {address.landmark && `, ${address.landmark}`}
                    </p>
                    <p className="text-muted-foreground">
                      {place}
                      {address.pincode && ` ${address.pincode}`}
                    </p>
                    <p className="mt-1.5 text-muted-foreground">Phone {address.phone}</p>
                  </div>
                </label>
              );
            })}
          </RadioGroup>
          <button
            type="button"
            onClick={onAdd}
            className={cn(
              "mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/40 hover:bg-neutral-50",
              focusRing
            )}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add a new address
          </button>
        </>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed px-4 py-8 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100">
            <MapPin className="h-5 w-5 text-foreground/70" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">Add an address to deliver your order to.</p>
          <Button className="mt-4 h-10 rounded-full px-5" onClick={onAdd}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add address
          </Button>
        </div>
      )}
    </section>
  );
}

function PaymentSection({ selected, onSelect }) {
  return (
    <section aria-labelledby="payment-heading" className="border-t pt-8">
      <StepHeading id="payment-heading" step={2} done={Boolean(selected)}>
        Payment method
      </StepHeading>
      <RadioGroup
        value={selected}
        onValueChange={onSelect}
        aria-labelledby="payment-heading"
        className="mt-4 grid gap-3"
      >
        {PAYMENT_METHODS.map(({ value, label, description, icon: Icon }) => {
          const id = `payment-${value.replace(/\s+/g, "-").toLowerCase()}`;
          return (
            <label key={value} htmlFor={id} className={cn(optionCard(selected === value), "items-center")}>
              <RadioGroupItem value={value} id={id} className="shrink-0" />
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100">
                <Icon className="h-4 w-4 text-foreground/80" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">{label}</span>
                <span className="block text-xs text-muted-foreground">{description}</span>
              </span>
            </label>
          );
        })}
      </RadioGroup>
    </section>
  );
}

function SummaryItem({ line }) {
  return (
    <li className="flex gap-3">
      <Link
        to={`/product/${line.productId}`}
        tabIndex={-1}
        aria-hidden="true"
        className="aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-md bg-muted"
      >
        {line.image && (
          <img src={line.image} alt="" loading="lazy" className="h-full w-full object-cover" />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium text-foreground">{line.name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Size {line.size} · Qty {line.quantity}
        </p>
      </div>
      <p className="shrink-0 text-sm font-medium text-foreground">
        {formatPrice(line.unit * line.quantity)}
      </p>
    </li>
  );
}

function OrderSummary({ lines, listTotal, itemsTotal, total, couponDiscount, coupon, children }) {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const productSavings = listTotal - itemsTotal;
  const totalSavings = productSavings + couponDiscount;

  return (
    <section aria-labelledby="summary-heading" className="rounded-2xl bg-neutral-50 p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="summary-heading" className="text-base font-semibold text-foreground">
          Order summary
        </h2>
        <Link
          to="/cart"
          className={cn(
            "rounded text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground",
            focusRing
          )}
        >
          Edit cart
        </Link>
      </div>

      <ul className="mt-4 space-y-3.5" aria-label="Items in your order">
        {lines.map((line) => (
          <SummaryItem key={line.id} line={line} />
        ))}
      </ul>

      <div className="mt-5 border-t pt-5">{coupon}</div>

      <dl className="mt-5 space-y-2.5 border-t pt-5 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Price ({plural(itemCount, "item")})</dt>
          <dd className="text-foreground">{formatPrice(listTotal)}</dd>
        </div>
        {productSavings > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Discount</dt>
            <dd className="text-success">−{formatPrice(productSavings)}</dd>
          </div>
        )}
        {couponDiscount > 0 && (
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Coupon</dt>
            <dd className="text-success">−{formatPrice(couponDiscount)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="text-success">{SHIPPING === 0 ? "Free" : formatPrice(SHIPPING)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t pt-3.5">
          <dt className="font-semibold text-foreground">Total</dt>
          <dd className="text-lg font-semibold text-foreground">{formatPrice(total)}</dd>
        </div>
      </dl>
      {totalSavings > 0 && (
        <p className="mt-1 text-right text-xs font-medium text-success">
          You save {formatPrice(totalSavings)}
        </p>
      )}

      {children}

      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3 w-3" aria-hidden="true" />
        Secure checkout
      </p>
    </section>
  );
}

export default function CheckoutPage() {
  const user = useSelector((state) => state.user.userInfo);
  const userId = user.id;
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [addresses, setAddresses] = useState([]);
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [coupons, setCoupons] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  // Set synchronously, so a second click (or Razorpay's callback racing a
  // click) can't place the order twice before React re-renders.
  const placingRef = useRef(false);
  // Drops the results of a load that a newer one (or leaving) replaced.
  const loadId = useRef(0);

  // Addresses, cart items and coupons load together. No addresses or no cart
  // yet comes back as 404, which just means "none".
  const load = useCallback(async () => {
    const id = ++loadId.current;
    setStatus("loading");
    const [addressResult, itemsResult, couponsResult] = await Promise.allSettled([
      axiosInstance.get(`/users/addresses/${userId}`),
      axiosInstance.get(`/users/items/${userId}`),
      axiosInstance.get("/users/coupons"),
    ]);
    if (id !== loadId.current) return;

    if (addressResult.status === "fulfilled") {
      const list = addressResult.value.data.addresses ?? [];
      setAddresses(list);
      // Start with the first saved address chosen, as most customers have one.
      if (list.length) setSelectedAddress((current) => current || list[0]._id);
    } else if (addressResult.reason?.response?.status !== 404) {
      console.error("Error fetching addresses:", addressResult.reason);
      notify.error("Couldn't load your saved addresses");
    }

    // Coupons are only suggestions: if they fail, the list just stays empty.
    if (couponsResult.status === "fulfilled") {
      setCoupons(couponsResult.value.data.coupens ?? []);
    }

    if (itemsResult.status === "fulfilled") {
      setItems(itemsResult.value.data.products ?? []);
      setSubtotal(itemsResult.value.data.totalCartPrice ?? 0);
      setStatus("ready");
    } else if (itemsResult.reason?.response?.status === 404) {
      setItems([]);
      setSubtotal(0);
      setStatus("ready");
    } else {
      console.error("Error fetching items:", itemsResult.reason);
      setStatus("error");
    }
  }, [userId]);

  useEffect(() => {
    load();
    return () => {
      loadId.current += 1;
    };
  }, [load]);

  // Once Razorpay is chosen, load its script so the payment window opens
  // without a wait. Loaded once per visit.
  useEffect(() => {
    if (selectedPaymentMethod === "RazorPay") loadRazorpay().catch(() => {});
  }, [selectedPaymentMethod]);

  const handleAddAddress = (newAddress) => {
    setAddresses((current) => [...current, newAddress]);
    if (newAddress?._id) setSelectedAddress(newAddress._id);
    setIsAddModalOpen(false);
  };

  const orderItems = items.filter((item) => item.productId);
  const lines = orderItems.map(toLine);
  const listTotal = lines.reduce((sum, line) => sum + line.listPrice * line.quantity, 0);
  const itemsTotal = lines.reduce((sum, line) => sum + line.unit * line.quantity, 0);
  const total = subtotal - couponDiscount + SHIPPING;

  // Returns whether the coupon was applied, so the coupon dialog can close.
  const applyCoupon = async (code) => {
    try {
      const response = await axiosInstance.post("/users/coupon/apply", {
        code,
        userId,
        subtotal,
      });
      setAppliedCoupon(response.data.coupon);
      setCouponDiscount(response.data.discountAmount);
      notify.success("Coupon applied");
      return true;
    } catch (error) {
      console.error("Error applying coupon:", error);
      notify.error(error.response?.data?.message || "Couldn't apply that coupon");
      return false;
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
    notify.success("Coupon removed");
  };

  // The server prices the order itself from what's being bought; the total
  // shown here goes along only so it can refuse if prices changed meanwhile.
  // For Razorpay it answers with the payment to open, and only the server
  // (after checking with Razorpay) marks the order paid.
  const handlePlaceOrder = async () => {
    if (placingRef.current) return;
    if (!selectedAddress || !selectedPaymentMethod) {
      notify.warning("Choose a delivery address and a payment method to place your order.");
      return;
    }

    placingRef.current = true;
    setPlacingOrder(true);
    try {
      const { data } = await axiosInstance.post("/users/order", {
        userId,
        address_id: selectedAddress,
        payment_method: selectedPaymentMethod,
        coupon: appliedCoupon?.code || null,
        items: orderItems.map((item) => ({
          productId: item.productId._id,
          size: item.size,
          quantity: item.quantity,
        })),
        expected_total: total,
      });

      // The order exists now, and the cart is empty, whatever the payment does.
      setItems([]);
      notifyCountsChanged();

      let order = data.order;
      if (data.payment) {
        const result = await payWithRazorpay(data.payment);
        order = result.data?.order ?? order;
        if (result.status === "pending") {
          notify.info("We're confirming your payment with Razorpay. Your order will update in a moment.");
        } else if (result.status === "failed") {
          notify.error("The payment failed. No money was taken.");
        }
      }
      setPlacedOrder(order);
      setShowConfirmation(true);
    } catch (error) {
      console.error("Error placing order:", error);
      const response = error.response?.data;
      if (response?.code === "PRICE_CHANGED") {
        notify.warning(response.message);
        setAppliedCoupon(null);
        setCouponDiscount(0);
        load();
      } else {
        notify.error(response?.message || "Couldn't place your order. Please try again.");
      }
    } finally {
      placingRef.current = false;
      setPlacingOrder(false);
    }
  };

  const canPlaceOrder = Boolean(selectedAddress && selectedPaymentMethod);
  const paysOnline = selectedPaymentMethod === "RazorPay";
  const placeOrderButton = (
    <Button
      className="mt-5 h-11 w-full rounded-full text-[15px]"
      onClick={handlePlaceOrder}
      disabled={!canPlaceOrder || placingOrder}
    >
      {placingOrder ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          {paysOnline ? "Waiting for payment…" : "Placing order…"}
        </>
      ) : paysOnline ? (
        `Pay ${formatPrice(total)}`
      ) : (
        "Place order"
      )}
    </Button>
  );

  let content;
  if (status === "loading") {
    content = <CheckoutSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load checkout"
        actions={
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={load}>
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else if (lines.length === 0) {
    content = (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        actions={
          <>
            <Button asChild className="h-10 rounded-full px-5">
              <Link to="/shop">Shop shirts</Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-full px-5">
              <Link to="/wishlist">View wishlist</Link>
            </Button>
          </>
        }
      >
        Add shirts to your cart to check out.
      </EmptyState>
    );
  } else {
    content = (
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-10">
        <div className="space-y-8 border-t pt-6">
          <AddressSection
            addresses={addresses}
            selected={selectedAddress}
            onSelect={setSelectedAddress}
            onAdd={() => setIsAddModalOpen(true)}
          />
          <PaymentSection selected={selectedPaymentMethod} onSelect={setSelectedPaymentMethod} />
        </div>

        <div className="mt-8 lg:sticky lg:top-24 lg:mt-0">
          <OrderSummary
            lines={lines}
            listTotal={listTotal}
            itemsTotal={itemsTotal}
            total={total}
            couponDiscount={couponDiscount}
            coupon={
              <CouponDisplayAtCheckout
                coupons={coupons}
                subtotal={subtotal}
                appliedCoupon={appliedCoupon}
                couponDiscount={couponDiscount}
                onApply={applyCoupon}
                onRemove={removeCoupon}
              />
            }
          >
            {placeOrderButton}
            {!canPlaceOrder && (
              <p className="mt-2.5 text-center text-xs text-muted-foreground">
                {!selectedAddress && !selectedPaymentMethod
                  ? "Choose a delivery address and payment method"
                  : !selectedAddress
                    ? "Choose a delivery address"
                    : "Choose a payment method"}
              </p>
            )}
          </OrderSummary>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      <div className="mb-5 flex items-baseline gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Checkout</h1>
        {status === "ready" && lines.length > 0 && (
          <span className="text-sm text-muted-foreground">{plural(lines.length, "item")}</span>
        )}
      </div>
      {content}

      {showConfirmation && (
        <OrderConfirmationModal
          order={placedOrder}
          onPaid={(order) => order && setPlacedOrder(order)}
          onClose={() => setShowConfirmation(false)}
        />
      )}
      <AddAddressModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddAddress}
      />
    </div>
  );
}
