/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy, Ticket } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import AccountSection from "@/ReuseComponets/User/AccountSection";
import EmptyState from "@/ReuseComponets/User/EmptyState";
import { formatPrice } from "@/ReuseComponets/User/shop/productDisplay";

const COPIED_FOR = 2500;

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const headline = (coupon) =>
  coupon.discount_type === "percentage"
    ? `${coupon.discount_value}% off`
    : `${formatPrice(Number(coupon.discount_value) || 0)} off`;

function CouponCard({ coupon, copied, onCopy }) {
  const percentage = coupon.discount_type === "percentage";
  return (
    <li className="flex flex-col rounded-xl border p-4">
      <p className="text-lg font-semibold text-foreground">{headline(coupon)}</p>
      {percentage && coupon.max_discount_amount > 0 && (
        <p className="text-xs text-muted-foreground">
          Up to {formatPrice(coupon.max_discount_amount)}
        </p>
      )}
      {coupon.description && (
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{coupon.description}</p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        Min. order {formatPrice(Number(coupon.min_purchase_amount) || 0)} · Valid till{" "}
        {formatDate(coupon.expiration_date)}
      </p>
      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed px-3 py-2">
          <code className="truncate font-mono text-sm font-semibold tracking-wider text-foreground">
            {coupon.code}
          </code>
          <button
            type="button"
            onClick={() => onCopy(coupon.code)}
            aria-label={copied ? `Copied ${coupon.code}` : `Copy code ${coupon.code}`}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              copied ? "text-success" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </li>
  );
}

const gridClass = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

function CouponsSkeleton() {
  return (
    <ul className={gridClass} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li key={i} className="rounded-xl border p-4">
          <div className="h-5 w-24 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-3.5 w-5/6 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-muted" />
          <div className="mt-5 h-10 animate-pulse rounded-lg bg-muted" />
        </li>
      ))}
    </ul>
  );
}

export default function DisplayCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [copiedCode, setCopiedCode] = useState(null);
  const copiedTimer = useRef(null);

  const loadCoupons = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await axiosInstance.get("/users/coupons");
      setCoupons(Array.isArray(data.coupens) ? data.coupens : []);
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching coupons:", error);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopiedCode(null), COPIED_FOR);
    } catch {
      notify.error("Couldn't copy the code. Please copy it by hand.");
    }
  };

  let content;
  if (status === "loading") {
    content = <CouponsSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your coupons"
        actions={
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={loadCoupons}>
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else if (coupons.length === 0) {
    content = (
      <EmptyState icon={Ticket} title="No coupons right now">
        New offers show up here. Check back soon.
      </EmptyState>
    );
  } else {
    content = (
      <ul className={gridClass}>
        {coupons.map((coupon) => (
          <CouponCard
            key={coupon._id ?? coupon.code}
            coupon={coupon}
            copied={copiedCode === coupon.code}
            onCopy={copyCode}
          />
        ))}
      </ul>
    );
  }

  return (
    <AccountSection title="Coupons" description="Copy a code and apply it at checkout.">
      {content}
    </AccountSection>
  );
}
