/* eslint-disable react/prop-types */
import { useState } from "react";
import { ChevronRight, Loader2, TicketPercent } from "lucide-react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatPrice } from "./shop/productDisplay";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

// What a coupon takes off this order, by the backend's rule (applyCoupon):
// a % rounded up or a flat amount, capped by its maximum and by the order.
const savingFor = (coupon, subtotal) => {
  const value = Number(coupon.discount_value) || 0;
  let amount =
    coupon.discount_type === "percentage" ? Math.ceil((subtotal * value) / 100) : value;
  if (coupon.max_discount_amount) amount = Math.min(amount, coupon.max_discount_amount);
  return Math.max(0, Math.min(amount, subtotal));
};

const offerText = (coupon) => {
  if (coupon.discount_type === "percentage") {
    const cap = coupon.max_discount_amount
      ? ` up to ${formatPrice(coupon.max_discount_amount)}`
      : "";
    return `${coupon.discount_value}% off${cap}`;
  }
  return `Flat ${formatPrice(coupon.discount_value)} off`;
};

function CouponOption({ offer, selected }) {
  const id = `coupon-${offer._id}`;
  const eligible = offer.shortBy === 0;
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex gap-3 rounded-xl border p-4 transition-colors",
        eligible ? "cursor-pointer hover:border-foreground/40" : "cursor-not-allowed bg-neutral-50",
        selected && "border-foreground bg-neutral-50 ring-1 ring-foreground hover:border-foreground"
      )}
    >
      <RadioGroupItem value={offer.code} id={id} disabled={!eligible} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <span
            className={cn(
              "rounded-md border border-dashed px-2 py-0.5 text-xs font-semibold uppercase tracking-wider",
              eligible ? "border-foreground/50 text-foreground" : "text-muted-foreground"
            )}
          >
            {offer.code}
          </span>
          {eligible && (
            <span className="shrink-0 text-sm font-semibold text-success">
              Save {formatPrice(offer.saving)}
            </span>
          )}
        </div>
        <p className={cn("mt-2 text-sm", eligible ? "text-foreground" : "text-muted-foreground")}>
          {offerText(offer)}
        </p>
        {offer.description && (
          <p className="mt-0.5 text-xs text-muted-foreground">{offer.description}</p>
        )}
        <p
          className={cn(
            "mt-1.5 text-xs",
            eligible ? "text-muted-foreground" : "font-medium text-warning"
          )}
        >
          {eligible
            ? offer.min_purchase_amount > 0
              ? `On orders over ${formatPrice(offer.min_purchase_amount)}`
              : "No minimum order"
            : `Add ${formatPrice(offer.shortBy)} more to use this coupon`}
        </p>
      </div>
    </label>
  );
}

// The coupon row of the order summary. It opens a dialog to type a code or
// pick one of the coupons on offer; once one is applied it shows the saving.
// CheckoutPage loads the coupons with the rest of the checkout.
export const CouponDisplayAtCheckout = ({
  coupons = [],
  subtotal,
  appliedCoupon,
  couponDiscount,
  onApply,
  onRemove,
}) => {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [selected, setSelected] = useState("");
  const [applying, setApplying] = useState(null); // "code" | "list" | null

  // Usable coupons first, biggest saving first.
  const offers = coupons
    .map((coupon) => ({
      ...coupon,
      saving: savingFor(coupon, subtotal),
      shortBy: Math.max(0, (Number(coupon.min_purchase_amount) || 0) - subtotal),
    }))
    .sort((a, b) => (a.shortBy > 0) - (b.shortBy > 0) || b.saving - a.saving);
  const usable = offers.filter((offer) => offer.shortBy === 0);
  const selectedOffer = offers.find((offer) => offer.code === selected);

  const openDialog = () => {
    setCode("");
    setSelected(usable[0]?.code ?? "");
    setOpen(true);
  };

  const apply = async (value, source) => {
    if (!value.trim() || applying) return;
    setApplying(source);
    const ok = await onApply(value.trim());
    setApplying(null);
    if (ok) setOpen(false);
  };

  if (appliedCoupon) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/5 px-4 py-3">
        <TicketPercent className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            <span className="uppercase tracking-wide">{appliedCoupon.code}</span> applied
          </p>
          <p className="text-xs text-success">You save {formatPrice(couponDiscount)}</p>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className={cn(
            "shrink-0 rounded text-xs font-semibold text-foreground underline underline-offset-4 hover:text-foreground/70",
            focusRing
          )}
        >
          Remove
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border bg-white px-4 py-3 text-left transition-colors hover:border-foreground/40",
          focusRing
        )}
      >
        <TicketPercent className="h-5 w-5 shrink-0 text-foreground/80" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">Apply coupon</span>
          <span className="block text-xs text-muted-foreground">
            {usable.length > 0
              ? `${usable.length} available · save up to ${formatPrice(usable[0].saving)}`
              : "Have a code? Enter it here"}
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-w-md flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:rounded-2xl">
          <DialogHeader className="border-b px-5 py-4 text-left">
            <DialogTitle className="text-base font-semibold">Apply coupon</DialogTitle>
            <DialogDescription className="sr-only">
              Enter a coupon code, or choose one of the coupons available for this order.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                apply(code, "code");
              }}
            >
              <label htmlFor="coupon-code" className="sr-only">
                Coupon code
              </label>
              <Input
                id="coupon-code"
                placeholder="Enter coupon code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                autoComplete="off"
                className="h-10 flex-1 rounded-full px-4 uppercase placeholder:normal-case"
              />
              <Button
                type="submit"
                variant="outline"
                className="h-10 min-w-[5.5rem] rounded-full px-5"
                disabled={applying !== null || !code.trim()}
              >
                {applying === "code" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-label="Checking" />
                ) : (
                  "Check"
                )}
              </Button>
            </form>

            {offers.length > 0 ? (
              <>
                <p className="mt-6 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Available coupons
                </p>
                <RadioGroup
                  value={selected}
                  onValueChange={setSelected}
                  aria-label="Available coupons"
                  className="mt-3 grid gap-3"
                >
                  {offers.map((offer) => (
                    <CouponOption key={offer._id} offer={offer} selected={offer.code === selected} />
                  ))}
                </RadioGroup>
              </>
            ) : (
              <p className="mt-6 text-center text-sm text-muted-foreground">
                No coupons are available right now.
              </p>
            )}
          </div>

          {offers.length > 0 && (
            <div className="flex items-center justify-between gap-4 border-t bg-neutral-50 px-5 py-4">
              <div>
                <p className="text-xs text-muted-foreground">You save</p>
                <p className="text-base font-semibold text-foreground">
                  {formatPrice(selectedOffer?.saving ?? 0)}
                </p>
              </div>
              <Button
                className="h-11 min-w-[8rem] rounded-full px-8 text-[15px]"
                disabled={applying !== null || !selected}
                onClick={() => apply(selected, "list")}
              >
                {applying === "list" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-label="Applying" />
                ) : (
                  "Apply"
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CouponDisplayAtCheckout;
