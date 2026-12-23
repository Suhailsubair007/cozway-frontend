import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import ReturnPopup from "./ReturnPopup";
import {
  ChevronRight,
  Home,
  Loader2,
  Package,
  CreditCard,
  FileText,
  Truck,
  Undo2,
  X,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import axiosInstance from "@/config/axiosConfig";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const breadcrumbLink = "hover:text-foreground transition-colors";

// Same sections and sizes as the loaded page, so nothing jumps when the order
// arrives.
function OrderDetailSkeleton() {
  return (
    <div
      className="container mx-auto py-10 px-4 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Loading order"
    >
      <Skeleton className="h-5 w-72 max-w-full mb-6" />
      <Skeleton className="h-9 w-56 mb-8" />
      <div className="bg-muted/50 rounded-lg p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-48" />
          </div>
          <Skeleton className="h-10 w-28" />
        </div>
        <Skeleton className="h-px w-full my-4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-8 w-40 mb-4" />
      <div className="h-[400px] rounded-md border p-4 space-y-6">
        {[0, 1].map((i) => (
          <div key={i} className="flex items-start gap-4 pb-4">
            <Skeleton className="h-20 w-20 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const userId = useSelector((state) => state.user.userInfo.id);
  const [orderData, setOrderData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cancelProductId, setCancelProductId] = useState(null);
  const [returningProductId, setReturningProductId] = useState(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [error, setError] = useState(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const cancelling = useRef(false);

  const loadOrder = useCallback(
    async (signal) => {
      const response = await axiosInstance.get(`/users/order/${id}`, { signal });
      return response.data.order;
    },
    [id]
  );

  // First load (and a new order id): skeleton until the order arrives. A
  // newer request cancels the older one.
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    loadOrder(controller.signal)
      .then((order) => setOrderData(order))
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error("Error fetching order:", err);
        setError(
          err.response?.status === 404
            ? "We couldn't find this order."
            : "Failed to fetch order details"
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [loadOrder]);

  // After a cancel or return: refresh in place, without the skeleton.
  const refreshOrder = async () => {
    try {
      setOrderData(await loadOrder());
    } catch (err) {
      console.error("Error refreshing order:", err);
    }
  };

  const handleCancel = (productId) => {
    setCancelProductId(productId);
  };

  const confirmCancel = async () => {
    if (cancelling.current) return;
    cancelling.current = true;
    const productId = cancelProductId;
    try {
      const response = await axiosInstance.patch(
        `/users/order/${id}/cancel/${productId}`,
        { userId }
      );
      if (response.status === 200) {
        await refreshOrder();
        toast.success("Product cancelled successfully");
        setCancelProductId(null);
      } else {
        toast.error("Failed to cancel product");
      }
    } catch (error) {
      console.error("Error cancelling product:", error);
      toast.error(error.response?.data?.message || "Couldn't cancel the product. Please try again.");
    } finally {
      cancelling.current = false;
    }
  };

  const handleReturn = (productId) => {
    setReturningProductId(productId);
    setIsReturnModalOpen(true);
  };

  const confirmReturn = async (reason, comments) => {
    try {
      const response = await axiosInstance.post(
        `/users/order/${id}/return/${returningProductId}`,
        {
          returnReason: reason,
          returnComments: comments,
        }
      );
      if (response.status === 200) {
        await refreshOrder();
        toast.success("Return request submitted successfully");
        setIsReturnModalOpen(false);
        setReturningProductId(null);
        return true;
      }
      toast.error("Failed to submit return request");
      return false;
    } catch (error) {
      console.error("Error submitting return request:", error);
      toast.error(error.response?.data?.message || "Error submitting return request");
      return false;
    }
  };

  const handleInvoiceDownload = async () => {
    if (downloadingInvoice) return;
    setDownloadingInvoice(true);
    try {
      const response = await axiosInstance.post(
        "/users/invoice",
        {
          orderId: id,
          userId: userId,
        },
        {
          responseType: "blob",
          headers: {
            Accept: "application/pdf",
          },
        }
      );
      const blob = new Blob([response.data], { type: "application/pdf" });
      const fileName = `invoice-${orderData.order_id}.pdf`;
      // file-saver loads only when an invoice is actually downloaded.
      const { saveAs } = await import("file-saver");
      saveAs(blob, fileName);

      toast.success("Invoice downloaded successfully");
    } catch (error) {
      console.error("Error downloading invoice:", error);
      toast.error("Couldn't download the invoice. Please try again.");
    } finally {
      setDownloadingInvoice(false);
    }
  };

  if (isLoading) return <OrderDetailSkeleton />;
  if (error || !orderData)
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <p className="text-red-500">{error ?? "No order found"}</p>
        <Link
          to="/profile/orders"
          className="mt-4 inline-block text-sm font-medium underline underline-offset-4"
        >
          Back to my orders
        </Link>
      </div>
    );

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="container mx-auto py-10 px-4 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-sm text-muted-foreground mb-6"
      >
        <Link to="/" className={`flex items-center ${breadcrumbLink}`}>
          <Home className="h-4 w-4 mr-1" />
          <span>Home</span>
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link to="/profile" className={breadcrumbLink}>
          Account
        </Link>
        <ChevronRight className="h-4 w-4" />
        <Link to="/profile/orders" className={breadcrumbLink}>
          My Orders
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">Order Details</span>
      </nav>

      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-foreground">Order Details</h1>
      </div>

      {/* Order Info */}
      <div className="bg-muted/50 rounded-lg p-6 mb-8">
        <div className="flex justify-between items-center mb-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              Ordered on {formatDate(orderData.placed_at)}
            </p>
            <p className="text-lg font-semibold">Order #{orderData.order_id}</p>
          </div>
          <Button
            onClick={handleInvoiceDownload}
            variant="outline"
            className="gap-2"
            disabled={downloadingInvoice}
          >
            {downloadingInvoice ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Invoice
          </Button>
        </div>
        <Separator className="my-4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Shipping Address */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-lg font-semibold">
              <Truck className="h-5 w-5 text-primary" />
              <h2>Shipping Address</h2>
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>{orderData.shipping_address.address}</p>
              <p>
                {orderData.shipping_address.district},{" "}
                {orderData.shipping_address.state}
              </p>
              <p>Pin Code - {orderData.shipping_address.pincode}</p>
              <p>Contact Number - {orderData.shipping_address.phone}</p>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-lg font-semibold">
              <CreditCard className="h-5 w-5 text-primary" />
              <h2>Payment Method</h2>
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>{orderData.payment_method}</p>
              <p>Status: {orderData.payment_status}</p>
            </div>
          </div>

          {/* Order Summary */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-lg font-semibold">
              <Package className="h-5 w-5 text-primary" />
              <h2>Order Summary</h2>
            </div>
            <div className="text-sm space-y-2">
              <div className="flex justify-between text-muted-foreground">
                <span>Items Total</span>
                <span>₹{orderData.total_price_with_discount.toFixed(0)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Total Discount</span>
                <span>₹{orderData.total_discount.toFixed(0)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping Charge</span>
                <span>₹{orderData.shipping_fee.toFixed(0)}</span>
              </div>
              <Separator className="my-2" />
              <div className="flex justify-between font-semibold">
                <span>Grand Total</span>
                <span>₹{orderData.total_price_with_discount.toFixed(0)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Products List */}
      <h2 className="text-2xl font-semibold mb-4">Order Items</h2>
      <ScrollArea className="h-[400px] rounded-md border p-4">
        <div className="space-y-6">
          {orderData.order_items.map((item, index) => (
            <div
              key={index}
              className="flex items-start gap-4 pb-4 border-b last:border-b-0"
            >
              <img
                src={item.product.images[0]}
                alt={item.product.name}
                width={80}
                height={80}
                loading="lazy"
                decoding="async"
                className="h-20 w-20 shrink-0 rounded-lg border bg-muted object-cover"
              />
              <div className="flex-1">
                <h3 className="font-medium">{item.product.name}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Quantity: {item.quantity} x ₹ {item.price.toFixed(0)}
                </p>
                <Badge variant="secondary" className="mt-2">
                  {item.product.category.name}
                </Badge>
                <p className="text-sm text-muted-foreground mt-2">
                  Status: {item.order_status}
                </p>
                {item.return_request && (
                  <Badge
                    variant={
                      item.return_request.is_requested
                        ? !item.return_request.is_response_send
                          ? "default"
                          : item.return_request.is_approved
                          ? "success"
                          : "destructive"
                        : null
                    }
                    className="mt-2"
                  >
                    {item.return_request.is_requested
                      ? !item.return_request.is_response_send
                        ? "Return Request Sent"
                        : item.return_request.is_approved
                        ? "Return Request Accepted"
                        : "Return Request Rejected"
                      : null}
                  </Badge>
                )}
              </div>
              <div className="text-right space-y-2">
                <p className="font-semibold">
                  ₹{(item.price * item.quantity).toFixed(0)}
                </p>
                {item.order_status === "delivered" &&
                  !item.return_request?.is_requested && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReturn(item._id)}
                      className="w-full"
                    >
                      <Undo2 className="w-4 h-4 mr-2" />
                      Return
                    </Button>
                  )}
                {item.order_status !== "cancelled" &&
                  item.order_status !== "shipped" &&
                  item.order_status !== "delivered" &&
                  !item.return_request?.is_requested && 
                  (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleCancel(item._id)}
                      className="w-full"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                  )}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Cancel Dialog */}
      <AlertDialog
        open={!!cancelProductId}
        onOpenChange={() => setCancelProductId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Are you sure you want to cancel this product?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cancelling this product will change its status to &ldquo;Cancelled&rdquo;.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCancelProductId(null)}>
              No, keep the product
            </AlertDialogCancel>
            <AlertDialogAction onClick={confirmCancel}>
              Yes, cancel the product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Return Modal */}
      <ReturnPopup
        open={isReturnModalOpen}
        onOpenChange={setIsReturnModalOpen}
        onSubmit={confirmReturn}
      />
    </div>
  );
}
