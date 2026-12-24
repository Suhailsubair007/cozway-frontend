/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Loader2, RefreshCw, Webhook } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import { ErrorState, NotFoundState } from "@/ReuseComponets/Admin/common/States";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import {
  AttemptStatusBadge,
  CopyValue,
  PaymentStatusBadge,
  methodLabel,
  purposeLabel,
  razorpayDashboardUrl,
  timeAgo,
} from "@/ReuseComponets/Admin/payments/paymentDisplay";
import { formatCurrency, formatDateTime } from "@/utils/format";

// What has happened to this payment, and what happens next, in a sentence.
function explain(payment) {
  const forOrder = payment.purpose === "order";
  switch (payment.status) {
    case "paid":
      return `Razorpay confirmed this payment ${formatDateTime(payment.paid_at)}${
        payment.method ? ` (${methodLabel(payment.method)})` : ""
      }. ${forOrder ? "The order is marked paid and can be shipped." : "The money was added to the customer's wallet."}`;
    case "failed":
      return `The customer's last attempt failed${
        payment.failure_reason ? `: “${payment.failure_reason}”` : ""
      }. They can try again until ${formatDateTime(payment.expires_at)} (${timeAgo(payment.expires_at)}); after that it expires${forOrder ? " and the order is cancelled" : ""}.`;
    case "expired":
      return forOrder
        ? "Not paid in time, so the order's items were cancelled and their stock released. If the money still arrives, it's applied and refunded to the customer's wallet."
        : "Not paid in time. Nothing was added to the wallet.";
    default:
      return `Waiting for the customer to pay. If they haven't by ${formatDateTime(payment.expires_at)} (${timeAgo(payment.expires_at)}), it expires${forOrder ? " and the order is cancelled, releasing its stock" : ""}.`;
  }
}

function SectionCard({ title, children }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">{children}</CardContent>
    </Card>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right">{children}</span>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <Skeleton className="h-16 w-full" />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-36 w-full" />
        ))}
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

const OBJECT_ID = /^[a-f\d]{24}$/i;

export default function PaymentDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | notfound | error
  const [syncing, setSyncing] = useState(false);
  const syncingRef = useRef(false);

  const backTo = `/admin/payments${location.state?.fromSearch ?? ""}`;

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!OBJECT_ID.test(id ?? "")) {
        setLoadState("notfound");
        return;
      }
      if (!silent) setLoadState("loading");
      try {
        const response = await axiosInstance.get(`/admin/payments/${id}`);
        setData(response.data);
        setLoadState("ready");
      } catch (error) {
        console.error("Error loading payment:", error);
        if (silent) return;
        setLoadState(error.response?.status === 404 ? "notfound" : "error");
      }
    },
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Asks Razorpay now and applies a captured payment, as the webhook would.
  const checkWithRazorpay = async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      const response = await axiosInstance.post(`/admin/payments/${id}/sync`);
      const { outcome, message } = response.data;
      if (outcome === "paid") notify.success(message);
      else if (outcome === "mismatch") notify.error(message);
      else notify.info(message);
      await load({ silent: true });
    } catch (error) {
      console.error("Error checking with Razorpay:", error);
      notify.error(error.response?.data?.message ?? "Couldn't check with Razorpay. Try again.");
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  };

  const backButton = (
    <Button asChild variant="outline">
      <Link to={backTo}>
        <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
        Back to payments
      </Link>
    </Button>
  );

  if (loadState !== "ready" || !data) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Payment details"
          breadcrumbs={[{ label: "Payments", to: backTo }, { label: "Payment details" }]}
          actions={backButton}
        />
        {loadState === "notfound" ? (
          <NotFoundState
            title="Payment not found"
            description="There's no payment with this ID, or the link is wrong."
            backTo={backTo}
            backLabel="Back to payments"
          />
        ) : loadState === "error" ? (
          <ErrorState
            title="Couldn't load this payment"
            description="Check your connection and try again."
            onRetry={() => load()}
          />
        ) : (
          <DetailSkeleton />
        )}
      </div>
    );
  }

  const { payment, attempts, attemptsError, webhooks, mode } = data;
  const order = payment.order;
  const user = payment.user;
  const tone = { paid: "default", failed: "destructive" }[payment.status] ?? "default";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${purposeLabel(payment.purpose)} · ${formatCurrency(payment.amount)}`}
        description={`Started ${formatDateTime(payment.createdAt)}${
          mode === "test" ? " · Razorpay test mode" : ""
        }`}
        documentTitle={`Payment ${payment.razorpay_order_id}`}
        breadcrumbs={[{ label: "Payments", to: backTo }, { label: payment.razorpay_order_id }]}
        actions={
          <>
            <Button onClick={checkWithRazorpay} disabled={syncing}>
              {syncing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Check with Razorpay
            </Button>
            <Button asChild variant="outline">
              <a
                href={razorpayDashboardUrl(payment.razorpay_payment_id || payment.razorpay_order_id)}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                Open in Razorpay
              </a>
            </Button>
          </>
        }
      />

      <Alert variant={tone}>
        <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <PaymentStatusBadge status={payment.status} className="self-start sm:self-auto" />
          <span>{explain(payment)}</span>
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <SectionCard title="Customer">
          {user ? (
            <>
              <p className="font-medium text-foreground">{user.name?.trim() || "Unnamed customer"}</p>
              <p className="break-all text-muted-foreground">{user.email}</p>
              {user.phone && <p className="text-muted-foreground">{user.phone}</p>}
            </>
          ) : (
            <p className="text-muted-foreground">Unknown customer</p>
          )}
        </SectionCard>

        <SectionCard title="Paying for">
          {payment.purpose === "order" ? (
            order ? (
              <>
                <Link
                  to={`/admin/orders/${order._id}`}
                  className="font-mono text-xs font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {order.order_id}
                </Link>
                <Row label="Order total">{formatCurrency(order.total_price_with_discount)}</Row>
                <Row label="Order payment">
                  <StatusBadge status={order.payment_status} />
                </Row>
              </>
            ) : (
              <p className="text-muted-foreground">The order no longer exists.</p>
            )
          ) : (
            <p className="text-muted-foreground">
              Adding {formatCurrency(payment.amount)} to the customer&apos;s wallet.
            </p>
          )}
        </SectionCard>

        <SectionCard title="Razorpay references">
          <Row label="Order ID">
            <CopyValue value={payment.razorpay_order_id} label="Razorpay order ID" />
          </Row>
          <Row label="Payment ID">
            <CopyValue value={payment.razorpay_payment_id} label="Razorpay payment ID" />
          </Row>
          <Row label="Method">{methodLabel(payment.method)}</Row>
        </SectionCard>

        <SectionCard title="Timeline">
          <Row label="Started">{formatDateTime(payment.createdAt)}</Row>
          {payment.paid_at ? (
            <Row label="Paid">{formatDateTime(payment.paid_at)}</Row>
          ) : (
            <Row label={payment.status === "expired" ? "Expired" : "Expires"}>
              {formatDateTime(payment.expires_at)}
            </Row>
          )}
          <Row label="Last change">{timeAgo(payment.updatedAt)}</Row>
        </SectionCard>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Attempts on Razorpay</CardTitle>
          <CardDescription>
            Every try the customer made, straight from Razorpay. Only a captured attempt counts as
            paid.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {attemptsError ? (
            <p className="px-6 pb-6 text-sm text-destructive">{attemptsError}</p>
          ) : !attempts?.length ? (
            <p className="px-6 pb-6 text-sm text-muted-foreground">
              No attempts yet: the customer hasn&apos;t tried to pay.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Time</TableHead>
                  <TableHead>Payment ID</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Razorpay fee</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts.map((attempt) => (
                  <TableRow key={attempt.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(attempt.created_at)}
                    </TableCell>
                    <TableCell className="max-w-[12rem]">
                      <CopyValue value={attempt.id} label="payment ID" />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {methodLabel(attempt.method)}
                      {attempt.via && (
                        <span className="block text-xs text-muted-foreground">{attempt.via}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <AttemptStatusBadge status={attempt.status} />
                    </TableCell>
                    <TableCell className="max-w-[18rem] text-sm text-muted-foreground">
                      {attempt.error_description ||
                        (attempt.amount_refunded > 0
                          ? `${formatCurrency(attempt.amount_refunded)} refunded`
                          : "—")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums text-muted-foreground">
                      {attempt.fee == null ? "—" : formatCurrency(attempt.fee)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                      {formatCurrency(attempt.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Webhooks received</CardTitle>
          <CardDescription>
            What Razorpay told the server directly about this payment, and what the server did.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {webhooks.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Webhook className="h-4 w-4" aria-hidden="true" />
              None received for this payment. If the webhook isn&apos;t registered yet, the payment
              is still confirmed from checkout or by &ldquo;Check with Razorpay&rdquo;.
            </p>
          ) : (
            <ol className="divide-y">
              {webhooks.map((event) => (
                <li
                  key={event._id}
                  className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-medium text-foreground">{event.event}</p>
                    {event.razorpay_payment_id && (
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {event.razorpay_payment_id}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {event.result && <StatusBadge status={event.result} />}
                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(event.received_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
