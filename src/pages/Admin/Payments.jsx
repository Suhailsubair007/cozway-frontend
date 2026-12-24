/* eslint-disable react/prop-types */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  Search,
  SearchX,
  TimerOff,
  Wallet,
} from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import { EmptyState, ErrorState, TableSkeletonRows } from "@/ReuseComponets/Admin/common/States";
import AdminPagination from "@/ReuseComponets/Admin/common/AdminPagination";
import { usePageParam } from "@/ReuseComponets/Admin/common/pagination";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import {
  CopyValue,
  PAYMENT_STATES,
  PaymentStatusBadge,
  methodLabel,
  purposeLabel,
  timeAgo,
} from "@/ReuseComponets/Admin/payments/paymentDisplay";
import { formatCurrency, formatDateTime, formatNumber } from "@/utils/format";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  ...Object.entries(PAYMENT_STATES).map(([value, state]) => ({ value, label: state.label })),
];

const PURPOSE_FILTERS = [
  { value: "all", label: "All types" },
  { value: "order", label: "Order payments" },
  { value: "wallet_topup", label: "Wallet top-ups" },
];

const WEBHOOK_EVENTS = "payment.authorized, payment.captured, payment.failed, order.paid";

function StatTile({ title, value, hint, icon: Icon, loading }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-28" />
        ) : (
          <p className="text-2xl font-semibold tabular-nums">{value}</p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">{loading ? "\u00a0" : hint}</p>
      </CardContent>
    </Card>
  );
}

function SetupRow({ label, children, hint }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">
        {children}
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </dd>
    </div>
  );
}

// Whether Razorpay is set up, and whether its webhooks are reaching us.
function RazorpaySetupCard({ setup, loading }) {
  const isLocal = setup && /\/\/(localhost|127\.0\.0\.1)/.test(setup.webhookUrl);

  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-base font-semibold">Razorpay connection</CardTitle>
      </CardHeader>
      <CardContent>
        {loading || !setup ? (
          <div className="space-y-3 py-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-5 w-full" />
            ))}
          </div>
        ) : (
          <dl className="divide-y">
            <SetupRow
              label="Mode"
              hint={
                setup.mode === "test"
                  ? "Test keys: payments are simulated and no real money moves."
                  : setup.mode === "off"
                    ? "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET aren't set on the server, so online payment is off."
                    : "Live keys: real money is collected."
              }
            >
              {setup.mode === "live" ? (
                <StatusBadge status="live" label="Live" tone="success" />
              ) : setup.mode === "test" ? (
                <StatusBadge status="test" label="Test mode" tone="warning" />
              ) : (
                <StatusBadge status="off" label="Not set up" tone="danger" />
              )}
            </SetupRow>
            {setup.keyId && (
              <SetupRow label="Key ID">
                <span className="font-mono text-xs">{setup.keyId}</span>
              </SetupRow>
            )}
            <SetupRow
              label="Webhook"
              hint={
                setup.webhookSecretSet
                  ? setup.lastWebhook
                    ? `Last: ${setup.lastWebhook.event} (${setup.lastWebhook.result ?? "handled"}), ${timeAgo(setup.lastWebhook.received_at)}. ${formatNumber(setup.webhooksLastDay)} in the last 24 hours.`
                    : "None received yet. Payments still complete from checkout and the expiry check, but register the webhook so a customer who closes the tab is confirmed right away."
                  : "RAZORPAY_WEBHOOK_SECRET isn't set on the server, so Razorpay's webhooks are refused."
              }
            >
              {!setup.webhookSecretSet ? (
                <StatusBadge status="off" label="Secret not set" tone="danger" />
              ) : setup.lastWebhook ? (
                <StatusBadge status="receiving" label="Receiving" tone="success" />
              ) : (
                <StatusBadge status="waiting" label="Secret set, nothing received" tone="warning" />
              )}
            </SetupRow>
            <SetupRow
              label="Webhook URL"
              hint={
                isLocal
                  ? "Razorpay can't reach localhost: register your deployed API's address, or a tunnel to this machine."
                  : `Razorpay Dashboard → Account & Settings → Webhooks. Events: ${WEBHOOK_EVENTS}.`
              }
            >
              <CopyValue value={setup.webhookUrl} label="webhook URL" />
            </SetupRow>
            <SetupRow
              label="Time to pay"
              hint="An online order not paid in this time is cancelled and its stock released. “Pay now” starts it again."
            >
              {setup.paymentWindowMinutes} minutes
            </SetupRow>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

function StatusLegend() {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-base font-semibold">What the statuses mean</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="divide-y">
          {Object.keys(PAYMENT_STATES).map((status) => (
            <div key={status} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-4">
              <dt className="sm:w-40 sm:shrink-0">
                <PaymentStatusBadge status={status} />
              </dt>
              <dd className="text-sm text-muted-foreground">{PAYMENT_STATES[status].help}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          The store never trusts the browser about money: a payment is marked paid only when
          Razorpay confirms it (checkout, webhook, or the server&apos;s own check).
        </p>
      </CardContent>
    </Card>
  );
}

export default function Payments() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = usePageParam();
  const status = searchParams.get("status") || "all";
  const purpose = searchParams.get("purpose") || "all";
  const query = searchParams.get("q") || "";
  const [search, setSearch] = useState(query);

  const [summary, setSummary] = useState(null);
  const [summaryState, setSummaryState] = useState("loading"); // loading | ready | error
  const [payments, setPayments] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadState, setLoadState] = useState("loading");
  const loadId = useRef(0);

  // Filters live in the URL, so refresh, Back and shared links keep them.
  const setFilter = useCallback(
    (key, value) => {
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params);
          if (!value || value === "all") next.delete(key);
          else next.set(key, value);
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  // Search as the admin types, once they pause.
  useEffect(() => {
    if (search.trim() === query) return undefined;
    const timer = setTimeout(() => setFilter("q", search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search, query, setFilter]);

  const loadSummary = useCallback(async () => {
    setSummaryState("loading");
    try {
      const { data } = await axiosInstance.get("/admin/payments/summary");
      setSummary(data);
      setSummaryState("ready");
    } catch (error) {
      console.error("Error loading payment summary:", error);
      setSummaryState("error");
    }
  }, []);

  const loadPayments = useCallback(async () => {
    const id = ++loadId.current;
    setLoadState("loading");
    try {
      const { data } = await axiosInstance.get("/admin/payments", {
        params: {
          page,
          limit: PAGE_SIZE,
          status: status === "all" ? undefined : status,
          purpose: purpose === "all" ? undefined : purpose,
          q: query || undefined,
        },
      });
      if (id !== loadId.current) return;
      setPayments(data.payments ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(Math.max(data.totalPages || 1, 1));
      setLoadState("ready");
    } catch (error) {
      if (id !== loadId.current) return;
      console.error("Error loading payments:", error);
      setLoadState("error");
    }
  }, [page, status, purpose, query]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    if (loadState === "ready" && payments.length === 0 && page > totalPages) {
      setPage(totalPages);
    }
  }, [loadState, payments.length, page, totalPages, setPage]);

  const hasFilters = status !== "all" || purpose !== "all" || Boolean(query);
  const clearFilters = () => {
    setSearch("");
    setSearchParams({}, { replace: true });
  };

  const openPayment = (id) =>
    navigate(`/admin/payments/${id}`, { state: { fromSearch: location.search } });

  const summaryLoading = summaryState !== "ready";
  const days = summary?.days ?? 30;
  const methods = summary?.methods ?? [];
  const methodTotal = methods.reduce((sum, m) => sum + m.count, 0);
  const topMethods = methods
    .slice(0, 3)
    .map((m) => `${methodLabel(m.method)} ${Math.round((m.count / methodTotal) * 100)}%`)
    .join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Online payments through Razorpay: order payments and wallet top-ups."
      />

      {summaryState === "error" ? (
        <ErrorState
          title="Couldn't load the payment summary"
          description="The figures and Razorpay status didn't load."
          onRetry={loadSummary}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile
              title={`Collected · ${days} days`}
              icon={CheckCircle2}
              loading={summaryLoading}
              value={formatCurrency(summary?.collected.amount, { decimals: 0 })}
              hint={`${formatNumber(summary?.collected.count)} payments · ${formatCurrency(summary?.collected.walletTopups.amount, { decimals: 0 })} of it wallet top-ups`}
            />
            <StatTile
              title="Waiting for payment"
              icon={Clock}
              loading={summaryLoading}
              value={formatNumber(summary?.waiting.count)}
              hint={`${formatCurrency(summary?.waiting.amount, { decimals: 0 })} not paid yet; their stock is held`}
            />
            <StatTile
              title={`Expired · ${days} days`}
              icon={TimerOff}
              loading={summaryLoading}
              value={formatNumber(summary?.expired.count)}
              hint="Not paid in time; orders cancelled, stock released"
            />
            <StatTile
              title={`Methods · ${days} days`}
              icon={CreditCard}
              loading={summaryLoading}
              value={methods.length ? methodLabel(methods[0].method) : "—"}
              hint={methods.length ? topMethods : "No paid payments yet"}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <RazorpaySetupCard setup={summary?.setup} loading={summaryLoading} />
            <StatusLegend />
          </div>
        </>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 border-b p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Customer, COZ…, order_… or pay_…"
                aria-label="Search payments"
                className="pl-9"
              />
            </div>
            <Select value={status} onValueChange={(value) => setFilter("status", value)}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Filter by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={purpose} onValueChange={(value) => setFilter("purpose", value)}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Filter by type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PURPOSE_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {loadState === "ready" && (
            <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              {formatNumber(total)} {total === 1 ? "payment" : "payments"}
            </p>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {loadState === "error" ? (
            <ErrorState
              title="Couldn't load payments"
              description="Check your connection and try again."
              onRetry={loadPayments}
              className="m-4"
            />
          ) : loadState === "ready" && payments.length === 0 ? (
            hasFilters ? (
              <EmptyState
                icon={SearchX}
                title="No payments match"
                description="Try another search, or clear the filters."
                className="m-4"
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Wallet}
                title="No online payments yet"
                description="Payments appear here when a customer pays for an order or adds money to their wallet with Razorpay."
                className="m-4"
              />
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Started</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>For</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Razorpay order</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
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
                  <TableSkeletonRows rows={PAGE_SIZE} columns={8} />
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment._id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateTime(payment.createdAt)}
                      </TableCell>
                      <TableCell className="min-w-[11rem] max-w-[15rem]">
                        {payment.user ? (
                          <>
                            <p className="truncate font-medium text-foreground">
                              {payment.user.name?.trim() || "Unnamed customer"}
                            </p>
                            <p className="truncate text-xs text-muted-foreground" title={payment.user.email}>
                              {payment.user.email}
                            </p>
                          </>
                        ) : (
                          <span className="text-muted-foreground">Unknown customer</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {payment.purpose === "order" && payment.order ? (
                          <Link
                            to={`/admin/orders/${payment.order._id}`}
                            className="font-mono text-xs font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {payment.order.order_id}
                          </Link>
                        ) : (
                          <span className="text-sm">{purposeLabel(payment.purpose)}</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {methodLabel(payment.method)}
                      </TableCell>
                      <TableCell className="max-w-[14rem]">
                        <PaymentStatusBadge status={payment.status} />
                        {payment.status === "failed" && payment.failure_reason && (
                          <p
                            className="mt-1 truncate text-xs text-muted-foreground"
                            title={payment.failure_reason}
                          >
                            {payment.failure_reason}
                          </p>
                        )}
                        {payment.status === "created" && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Expires {timeAgo(payment.expires_at)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[12rem]">
                        <CopyValue value={payment.razorpay_order_id} label="Razorpay order ID" />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                        {formatCurrency(payment.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <IconButton label="View payment" onClick={() => openPayment(payment._id)}>
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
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

      {summary?.setup?.mode === "off" && (
        <p className="flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          Online payment is off until the Razorpay keys are set on the server.
        </p>
      )}
    </div>
  );
}
