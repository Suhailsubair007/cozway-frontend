/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useReducedMotion } from "framer-motion";
import { AlertCircle, ChevronRight, Package } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import AccountSection from "./AccountSection";
import EmptyState from "./EmptyState";
import RetryPayment from "./Payment/RetryPayment";
import { ShopPagination } from "./shop/ShopPagination";
import { formatPrice } from "./shop/productDisplay";
import {
  StatusBadge,
  arrivingBy,
  formatOrderDate,
  orderStatus,
  plural,
} from "./orders/orderDisplay";

const PAGE_SIZE = 6;

// One order as a row: its first item's picture, what's in it, its status and
// total. The whole row opens the order (the name is a link stretched over
// it); "Pay now" sits above that link.
function OrderRow({ order, userInfo, onPaid }) {
  const items = order.order_items ?? [];
  const first = items[0]?.product;
  const more = items.length - 1;
  const status = orderStatus(order);
  const arriving = arrivingBy(order);
  const total = Number(order.total_price_with_discount) || 0;
  const failed = status.label === "Payment failed";

  return (
    <li className="relative flex gap-4 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:bg-neutral-50 sm:p-4">
      <div className="relative w-14 shrink-0 sm:w-16">
        <div className="aspect-[3/4] overflow-hidden rounded-lg bg-muted">
          {first?.images?.[0] && (
            <img
              src={first.images[0]}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          )}
        </div>
        {more > 0 && (
          <span className="absolute -bottom-1.5 -right-1.5 rounded-full border-2 border-background bg-foreground px-1.5 text-[11px] font-medium leading-4 text-background">
            +{more}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <StatusBadge status={status} />
          {arriving && <span className="text-xs text-muted-foreground">Arriving by {arriving}</span>}
        </div>
        <h3 className="mt-1.5 line-clamp-1 text-sm font-medium text-foreground">
          <Link
            to={`/profile/orders/${order._id}`}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
          >
            {first?.name ?? "Order"}
            {more > 0 && <span className="text-muted-foreground"> and {plural(more, "more item")}</span>}
          </Link>
        </h3>
        <p className="mt-0.5 flex flex-wrap gap-x-1.5 text-xs text-muted-foreground">
          <span className="break-all">#{order.order_id}</span>
          <span aria-hidden="true">·</span>
          <span>{formatOrderDate(order.placed_at)}</span>
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{formatPrice(total)}</p>
        {failed ? (
          <RetryPayment
            amount={Math.round(total)}
            buttonName="Pay now"
            userInfo={userInfo}
            orderId={order._id}
            onPaid={onPaid}
            className="relative z-10 h-8 px-3 text-xs"
          />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        )}
      </div>
    </li>
  );
}

// The same rows and sizes as the loaded list, so nothing moves when it arrives.
function OrdersSkeleton() {
  return (
    <ul className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-4 rounded-xl border p-3 sm:p-4">
          <div className="aspect-[3/4] w-14 shrink-0 animate-pulse rounded-lg bg-muted sm:w-16" />
          <div className="flex-1 space-y-2 pt-0.5">
            <div className="h-5 w-24 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-3/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/5 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-4 w-14 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}

export default function MyOrders() {
  const reduceMotion = useReducedMotion();
  const userInfo = useSelector((state) => state.user.userInfo);
  const userId = userInfo.id;
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [pageLoading, setPageLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const listTopRef = useRef(null);
  const hasLoaded = useRef(false);

  // One request per page; a newer one cancels the older, so a slow reply
  // can't show the wrong page. After the first load the current orders stay
  // on screen (dimmed) while the next page loads.
  useEffect(() => {
    const controller = new AbortController();
    if (hasLoaded.current) setPageLoading(true);
    axiosInstance
      .get(`/users/orders/${userId}`, {
        params: { page, limit: PAGE_SIZE },
        signal: controller.signal,
      })
      .then(({ data }) => {
        setOrders(data.orders ?? []);
        setTotalPages(Number(data.totalPages) || 0);
        setStatus("ready");
        hasLoaded.current = true;
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        // No orders yet comes back as a 404.
        if (error.response?.status === 404) {
          setOrders([]);
          setTotalPages(0);
          setStatus("ready");
          hasLoaded.current = true;
          return;
        }
        console.error("Error fetching orders:", error);
        if (!hasLoaded.current) setStatus("error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPageLoading(false);
      });
    return () => controller.abort();
  }, [userId, page, reloadKey]);

  const changePage = (next) => {
    if (next < 1 || next > totalPages || next === page || pageLoading) return;
    setPage(next);
    listTopRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  };

  // After a retried payment goes through, reload the page being shown.
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  let content;
  if (status === "loading") {
    content = <OrdersSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your orders"
        actions={
          <Button
            variant="outline"
            className="h-10 rounded-full px-5"
            onClick={() => {
              setStatus("loading");
              reload();
            }}
          >
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else if (orders.length === 0) {
    content = (
      <EmptyState
        icon={Package}
        title="No orders yet"
        actions={
          <Button asChild className="h-10 rounded-full px-5">
            <Link to="/shop">Shop shirts</Link>
          </Button>
        }
      >
        When you place an order, you can track it here.
      </EmptyState>
    );
  } else {
    content = (
      <>
        <ul
          aria-busy={pageLoading}
          className={cn("space-y-3 transition-opacity duration-200", pageLoading && "opacity-60")}
        >
          {orders.map((order) => (
            <OrderRow key={order._id} order={order} userInfo={userInfo} onPaid={reload} />
          ))}
        </ul>
        <ShopPagination page={page} totalPages={totalPages} onPageChange={changePage} />
      </>
    );
  }

  return (
    <div ref={listTopRef} className="scroll-mt-24">
      <AccountSection
        title="My orders"
        description="Track orders, get invoices and request returns."
      >
        {content}
      </AccountSection>
    </div>
  );
}
