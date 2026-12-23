import { Link, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import axiosInstance from "@/config/axiosConfig";
import { Skeleton } from "@/components/ui/skeleton";
import NoOrdersFallback from "./NoOrderFallback";
import { HomeIcon as House, ChevronRight, Undo2 } from "lucide-react";
import { useSelector } from "react-redux";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import RetryPayment from "./Payment/RetryPayment";

const PAGE_SIZE = 2;

const getStatusColor = (status) => {
  switch (status?.toUpperCase()) {
    case "DELIVERED":
      return "text-green-600";
    case "PROCESSING":
      return "text-green-500";
    case "PENDING":
      return "text-yellow-600";
    case "FAILED":
      return "text-red-600";
    default:
      return "text-gray-600";
  }
};

// Same card, rows and sizes as a real order, so the page doesn't move when
// the orders arrive.
function OrderCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6" aria-hidden="true">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
        <Skeleton className="h-7 w-1/3" />
        <Skeleton className="h-5 w-1/4 mt-1 sm:mt-0" />
      </div>
      <div className="space-y-4">
        {[0, 1].map((itemIndex) => (
          <div
            key={itemIndex}
            className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 border-b pb-4 last:border-b-0 last:pb-0"
          >
            <Skeleton className="w-20 h-20 shrink-0 rounded-lg" />
            <div className="flex-1 min-w-0 space-y-2">
              <Skeleton className="h-5 w-2/3" />
              <div className="flex flex-col gap-1 sm:flex-row sm:gap-6">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-10 w-28 mt-4 sm:mt-0" />
      </div>
    </div>
  );
}

export default function MyOrders() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const userInfo = useSelector((state) => state.user.userInfo);
  const userId = userInfo.id;
  const [orders, setOrders] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [pageLoading, setPageLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const listTopRef = useRef(null);
  const hasLoaded = useRef(false);

  // One request per page; a newer one cancels the older, so a slow reply
  // can't show the wrong page. After the first load, the current orders stay
  // on screen (dimmed) while the next page loads, so the list doesn't collapse.
  useEffect(() => {
    const controller = new AbortController();
    if (hasLoaded.current) setPageLoading(true);
    axiosInstance
      .get(`/users/orders/${userId}?page=${currentPage}&limit=${PAGE_SIZE}`, {
        signal: controller.signal,
      })
      .then((response) => {
        setOrders(response.data.orders ?? []);
        setTotalPages(Number(response.data.totalPages) || 0);
        setStatus("ready");
        hasLoaded.current = true;
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        // No orders yet comes back as 404.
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
  }, [userId, currentPage, reloadKey]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage || pageLoading) return;
    setCurrentPage(newPage);
    listTopRef.current?.scrollIntoView({
      block: "start",
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  // After a retried payment goes through, reload the page the customer is on.
  const reloadOrders = useCallback(() => setReloadKey((key) => key + 1), []);

  const disabledLink = "pointer-events-none opacity-50";

  let content;
  if (status === "loading") {
    content = (
      <>
        <OrderCardSkeleton />
        <OrderCardSkeleton />
      </>
    );
  } else if (status === "error") {
    content = (
      <div className="bg-white rounded-lg shadow-sm p-10 text-center">
        <p className="text-sm text-gray-600">We couldn&apos;t load your orders.</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => {
            setStatus("loading");
            setReloadKey((key) => key + 1);
          }}
        >
          Try again
        </Button>
      </div>
    );
  } else if (orders.length === 0) {
    content = <NoOrdersFallback />;
  } else {
    content = orders.map((order) => (
      <div key={order._id} className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Order ID: {order.order_id}</h2>
          <p className="text-sm text-gray-600 mt-1 sm:mt-0">
            Placed on: {new Date(order.placed_at).toLocaleDateString()}
          </p>
        </div>
        <div className="space-y-4">
          {order.order_items.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 border-b pb-4 last:border-b-0 last:pb-0"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-muted">
                <img
                  src={item.product.images[0]}
                  alt={item.product.name}
                  width={80}
                  height={80}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-gray-900">{item.product.name}</h3>
                <div className="mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:space-x-6">
                  <p className="text-sm text-gray-500">Quantity: {item.quantity}</p>
                  <p className="text-sm text-gray-500">Price: ₹{item.price.toFixed(0)}</p>
                  <p className="text-sm font-medium text-gray-900">
                    Total: ₹{item.totalProductPrice.toFixed(0)}
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 mt-2 sm:mt-0">
                <p className={`text-sm font-medium ${getStatusColor(order?.order_status)}`}>
                  {order?.order_status}
                </p>
                {/* Returns are requested per item on the order's page. */}
                {order?.order_status === "delivered" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/orders/${order._id}`)}
                    className="flex items-center space-x-2"
                  >
                    <Undo2 className="w-4 h-4" />
                    <span>Return Order</span>
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <p className="text-lg font-medium text-gray-900">
              Total Amount: ₹{order.total_price_with_discount.toFixed(2)}
            </p>
            <p className="text-sm text-gray-600">Payment Method: {order?.payment_method}</p>
            <p className="text-sm text-gray-600">Payment Status: {order?.payment_status}</p>
          </div>
          <div className="flex flex-wrap gap-3 mt-4 sm:mt-0">
            <Button variant="default" onClick={() => navigate(`/orders/${order._id}`)}>
              View Details
            </Button>
            {order?.payment_status === "Failed" && (
              <RetryPayment
                amount={order?.total_price_with_discount.toFixed(0)}
                buttonName="Pay Now"
                userInfo={userInfo}
                orderId={order._id}
                onPaid={reloadOrders}
              />
            )}
          </div>
        </div>
      </div>
    ));
  }

  return (
    <div className="mx-auto p-8 bg-gray-50">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4">
        <ol className="flex items-center space-x-2">
          <li className="flex items-center">
            <Link
              to="/"
              className="text-gray-500 hover:text-gray-900 flex items-center transition-colors duration-200"
            >
              <House className="w-5 h-5" />
              <span className="sr-only">Home</span>
            </Link>
          </li>
          <li className="flex items-center">
            <ChevronRight className="w-5 h-5" />
          </li>
          <li>
            <Link
              to="/profile"
              className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
            >
              Account
            </Link>
          </li>
          <li className="flex items-center">
            <ChevronRight className="w-5 h-5" />
          </li>
          <li>
            <span className="text-gray-900 font-medium" aria-current="page">
              My Orders
            </span>
          </li>
        </ol>
      </nav>

      {/* Header */}
      <div ref={listTopRef} className="flex justify-between items-center mb-6 scroll-mt-24">
        <h1 className="text-2xl font-bold text-gray-900">My Orders</h1>
        {userInfo?.name && <div className="text-gray-600">Welcome, {userInfo.name}</div>}
      </div>

      {/* Orders List */}
      <div
        aria-busy={status === "loading" || pageLoading}
        className={cn("space-y-8 transition-opacity duration-200", pageLoading && "opacity-60")}
      >
        {content}
      </div>

      {status === "ready" && totalPages > 1 && (
        <Pagination className="mt-8">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => handlePageChange(currentPage - 1)}
                aria-disabled={currentPage === 1}
                className={cn("cursor-pointer", currentPage === 1 && disabledLink)}
              />
            </PaginationItem>
            {Array.from({ length: totalPages }, (_, index) => (
              <PaginationItem key={index}>
                <PaginationLink
                  onClick={() => handlePageChange(index + 1)}
                  isActive={currentPage === index + 1}
                  className="cursor-pointer"
                >
                  {index + 1}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() => handlePageChange(currentPage + 1)}
                aria-disabled={currentPage === totalPages}
                className={cn("cursor-pointer", currentPage === totalPages && disabledLink)}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
