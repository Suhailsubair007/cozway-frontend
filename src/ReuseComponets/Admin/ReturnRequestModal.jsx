/* eslint-disable react/prop-types */
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import { formatCurrency } from "@/utils/format";

// Review dialog for one item's return request.
// - item: the order item (selectedSize, quantity, price, totalProductPrice, return_request)
// - product: the item's populated product ({ name, images }), or null while
//   loading / if it is no longer available
// - pendingAction: "approve" | "reject" | null. While set, both buttons are
//   disabled, only the clicked one spins, and the dialog can't be closed.
export function ReturnRequestModal({
  open,
  onOpenChange,
  orderCode,
  item,
  product,
  isLoadingItem = false,
  pendingAction = null,
  onApprove,
  onReject,
}) {
  const isSaving = pendingAction !== null;
  const request = item?.return_request ?? {};
  const lineTotal =
    typeof item?.totalProductPrice === "number"
      ? item.totalProductPrice
      : (item?.price ?? 0) * (item?.quantity ?? 0);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSaving) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Return request</DialogTitle>
          <DialogDescription>
            {orderCode ? `Order ${orderCode}. ` : ""}Review the customer&apos;s
            reason, then approve or reject the return.
          </DialogDescription>
        </DialogHeader>

        {item && (
          <div className="flex gap-4 rounded-lg border p-3">
            {isLoadingItem ? (
              <Skeleton className="h-20 w-16 shrink-0 rounded-md" />
            ) : (
              <ImageWithFallback
                src={product?.images?.[0]}
                alt={product?.name ?? "Returned product"}
                width={64}
                className="h-20 w-16 shrink-0 rounded-md border"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1">
              {isLoadingItem ? (
                <Skeleton className="h-4 w-40" />
              ) : (
                <p className="truncate font-medium text-foreground">
                  {product?.name ?? "Product details unavailable"}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                Size {item.selectedSize ?? "—"} · Qty {item.quantity} ·{" "}
                {formatCurrency(item.price)} each
              </p>
              <p className="text-sm font-medium tabular-nums text-foreground">
                {formatCurrency(lineTotal)}
              </p>
            </div>
          </div>
        )}

        <dl className="grid gap-4 text-sm">
          <div>
            <dt className="font-medium text-foreground">Reason</dt>
            <dd className="mt-1 break-words text-muted-foreground">
              {request.reason?.trim() || "No reason given"}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Customer comment</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">
              {request.comment?.trim() || "No comment"}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-muted-foreground">
          Approving marks the item as returned and refunds it to the
          customer&apos;s wallet if it was paid for. Rejecting keeps it as
          delivered.
        </p>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="destructive" onClick={onReject} disabled={isSaving}>
            {pendingAction === "reject" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {pendingAction === "reject" ? "Rejecting…" : "Reject return"}
          </Button>
          <Button onClick={onApprove} disabled={isSaving}>
            {pendingAction === "approve" && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {pendingAction === "approve" ? "Approving…" : "Approve return"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
