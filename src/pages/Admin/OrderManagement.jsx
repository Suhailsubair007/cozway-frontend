import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notify";
import { Eye, ShoppingCart } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { ReturnRequestModal } from "@/ReuseComponets/Admin/ReturnRequestModal";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import {
  EmptyState,
  ErrorState,
  TableSkeletonRows,
} from "@/ReuseComponets/Admin/common/States";
import AdminPagination from "@/ReuseComponets/Admin/common/AdminPagination";
import { usePageParam } from "@/ReuseComponets/Admin/common/pagination";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import { formatCurrency, formatDate } from "@/utils/format";

// The backend allows up to 100 per page; 10 keeps the table scannable.
const PAGE_SIZE = 10;

// A return request the admin can answer: only delivered items can be
// returned (the backend refuses the rest).
const isOpenReturnRequest = (item) =>
  item.order_status === "delivered" &&
  item.return_request?.is_requested &&
  !item.return_request?.is_response_send;

// One fulfilment status for the whole order: the items' shared status, or
// "mixed" with a count per status ("2 delivered, 1 cancelled").
const fulfilmentOf = (items = []) => {
  if (items.length === 0) return { status: null, summary: "" };
  const counts = items.reduce((acc, item) => {
    acc[item.order_status] = (acc[item.order_status] || 0) + 1;
    return acc;
  }, {});
  const statuses = Object.keys(counts);
  if (statuses.length === 1) return { status: statuses[0], summary: "" };
  return {
    status: "mixed",
    summary: statuses.map((status) => `${counts[status]} ${status}`).join(", "),
  };
};

export default function OrderManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const [page, setPage] = usePageParam();
  const [orders, setOrders] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | error

  // Return request review
  const [returnTarget, setReturnTarget] = useState(null); // { orderId, orderCode, item, product }
  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [isLoadingReturnItem, setIsLoadingReturnItem] = useState(false);
  const [pendingReturnAction, setPendingReturnAction] = useState(null); // "approve" | "reject" | null
  const returnSubmittingRef = useRef(false);
  const returnLookupRef = useRef(0);

  // `silent` refreshes the list in place (after answering a return) without
  // swapping the table for a skeleton.
  const fetchOrders = useCallback(async (pageNumber, { silent = false } = {}) => {
    if (!silent) setLoadState("loading");
    try {
      const response = await axiosInstance.get("/admin/orders", {
        params: { page: pageNumber, limit: PAGE_SIZE },
      });
      setOrders(response.data.orders ?? []);
      setTotalPages(Math.max(response.data.totalPages || 1, 1));
      setLoadState("ready");
    } catch (error) {
      console.error("Error fetching orders:", error);
      if (silent) {
        notify.error("Couldn't refresh the orders list. Reload the page to see the latest.");
      } else {
        setLoadState("error");
      }
    }
  }, []);

  useEffect(() => {
    fetchOrders(page);
  }, [page, fetchOrders]);

  // A page number past the end (old link, or the last order on it was
  // removed) goes to the last page instead of showing "No orders".
  useEffect(() => {
    if (loadState === "ready" && orders.length === 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [loadState, orders.length, page, totalPages, setPage]);

  const openOrder = (orderId) =>
    navigate(`/admin/orders/${orderId}`, { state: { fromSearch: location.search } });

  const openReturnRequest = async (order) => {
    const item = order.order_items.find(isOpenReturnRequest);
    if (!item) return;

    const lookupId = ++returnLookupRef.current;
    setReturnTarget({ orderId: order._id, orderCode: order.order_id, item, product: null });
    setIsReturnOpen(true);
    setIsLoadingReturnItem(true);

    // The list doesn't include product details; the order detail does.
    try {
      const response = await axiosInstance.get(`/admin/order/${order._id}`);
      const detailedItem = response.data.order?.order_items?.find(
        (orderItem) => orderItem._id === item._id
      );
      if (returnLookupRef.current === lookupId) {
        setReturnTarget((prev) =>
          prev ? { ...prev, product: detailedItem?.product ?? null } : prev
        );
      }
    } catch (error) {
      // The dialog still shows the size, quantity, price and reason.
      console.error("Error loading the returned product:", error);
    } finally {
      if (returnLookupRef.current === lookupId) setIsLoadingReturnItem(false);
    }
  };

  const handleReturnResponse = async (isApproved) => {
    // Ignore double clicks while the first request is still running.
    if (returnSubmittingRef.current || !returnTarget) return;
    returnSubmittingRef.current = true;
    setPendingReturnAction(isApproved ? "approve" : "reject");

    try {
      const response = await axiosInstance.post(
        `/admin/orders/${returnTarget.orderId}/return-response`,
        {
          itemId: returnTarget.item._id,
          isApproved,
        }
      );

      if (response.data.success) {
        notify.success(isApproved ? "Return approved." : "Return rejected.");
        setIsReturnOpen(false);
        fetchOrders(page, { silent: true });
      } else {
        notify.error("Couldn't process the return request. Try again.");
      }
    } catch (error) {
      console.error("Error processing return request:", error);
      notify.error(
        error.response?.data?.message ||
          "Couldn't process the return request. Try again."
      );
      // e.g. it was already answered in another tab: show the current state.
      setIsReturnOpen(false);
      fetchOrders(page, { silent: true });
    } finally {
      returnSubmittingRef.current = false;
      setPendingReturnAction(null);
    }
  };

  const header = (
    <PageHeader
      title="Orders"
      description="Track payments, fulfilment and return requests for every order."
    />
  );

  if (loadState === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="Couldn't load orders"
          description="The orders list didn't load. Check your connection and try again."
          onRetry={() => fetchOrders(page)}
        />
      </div>
    );
  }

  if (loadState === "ready" && orders.length === 0 && page <= totalPages) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState
          icon={ShoppingCart}
          title="No orders yet"
          description="Orders placed on the store will appear here."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Fulfilment</TableHead>
                <TableHead>Return</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                loadState === "ready"
                  ? "animate-in fade-in-0 duration-300 motion-reduce:animate-none"
                  : undefined
              }
            >
              {loadState === "loading" ? (
                <TableSkeletonRows rows={PAGE_SIZE} columns={9} />
              ) : (
                orders.map((order) => {
                  const fulfilment = fulfilmentOf(order.order_items);
                  const openReturns = order.order_items.filter(isOpenReturnRequest).length;
                  const itemCount = order.order_items.reduce(
                    (sum, item) => sum + (item.quantity || 0),
                    0
                  );

                  return (
                    <TableRow key={order._id}>
                      <TableCell className="max-w-[11rem]">
                        <Link
                          to={`/admin/orders/${order._id}`}
                          state={{ fromSearch: location.search }}
                          className="block truncate font-mono text-xs font-medium text-foreground transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          title={order.order_id}
                        >
                          {order.order_id}
                        </Link>
                      </TableCell>
                      <TableCell className="min-w-[12rem] max-w-[16rem]">
                        {order.userId ? (
                          <>
                            <p className="truncate font-medium text-foreground">
                              {order.userId.name?.trim() || "Unnamed customer"}
                            </p>
                            <p
                              className="truncate text-xs text-muted-foreground"
                              title={order.userId.email}
                            >
                              {order.userId.email}
                            </p>
                          </>
                        ) : (
                          <p className="text-muted-foreground">Unknown customer</p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(order.placed_at)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{itemCount}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <StatusBadge status={order.payment_status} />
                          <p className="whitespace-nowrap text-xs text-muted-foreground">
                            {order.payment_method}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {fulfilment.status === "mixed" ? (
                          <div className="space-y-1" title={fulfilment.summary}>
                            <StatusBadge status="mixed" label="Mixed" tone="neutral" />
                            <p className="whitespace-nowrap text-xs text-muted-foreground">
                              {fulfilment.summary}
                            </p>
                          </div>
                        ) : fulfilment.status ? (
                          <StatusBadge status={fulfilment.status} />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {openReturns > 0 ? (
                          <button
                            type="button"
                            onClick={() => openReturnRequest(order)}
                            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            aria-label={`Review return request for order ${order.order_id}`}
                          >
                            <StatusBadge
                              status="return requested"
                              label={
                                openReturns > 1
                                  ? `${openReturns} returns requested`
                                  : "Return requested"
                              }
                              className="cursor-pointer transition-colors hover:bg-warning/20"
                            />
                          </button>
                        ) : (
                          <span className="text-muted-foreground">
                            —<span className="sr-only">No open return request</span>
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                        {formatCurrency(order.total_price_with_discount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <IconButton label="View order" onClick={() => openOrder(order._id)}>
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>

        {loadState === "ready" && totalPages > 1 && (
          <CardFooter className="border-t p-4">
            <AdminPagination
              className="w-full"
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </CardFooter>
        )}
      </Card>

      <ReturnRequestModal
        open={isReturnOpen}
        onOpenChange={setIsReturnOpen}
        orderCode={returnTarget?.orderCode}
        item={returnTarget?.item}
        product={returnTarget?.product}
        isLoadingItem={isLoadingReturnItem}
        pendingAction={pendingReturnAction}
        onApprove={() => handleReturnResponse(true)}
        onReject={() => handleReturnResponse(false)}
      />
    </div>
  );
}
