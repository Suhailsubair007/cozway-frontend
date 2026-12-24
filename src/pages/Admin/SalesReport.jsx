/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { notify } from "@/lib/notify";
import { saveAs } from "file-saver";
import {
  CalendarRange,
  FileSpreadsheet,
  FileText,
  Loader2,
  Percent,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import FormField from "@/ReuseComponets/Admin/common/FormField";
import AdminPagination from "@/ReuseComponets/Admin/common/AdminPagination";
import { usePageParam } from "@/ReuseComponets/Admin/common/pagination";
import {
  EmptyState,
  ErrorState,
  TableSkeletonRows,
} from "@/ReuseComponets/Admin/common/States";
import { formatCurrency, formatDate, formatNumber } from "@/utils/format";
import { storeToday } from "@/utils/storeDate";

const ITEMS_PER_PAGE = 10;

const EMPTY_REPORT = {
  salesReport: [],
  totalSalesCount: 0,
  totalOrderAmount: 0,
  totalDiscount: 0,
  totalPage: 0,
  page: 1,
};

// What each period covers on the server (salesController getReportFilter).
const PERIODS = [
  { value: "daily", label: "Daily", description: "Today's sales" },
  { value: "weekly", label: "Weekly", description: "Sales in the last 7 days" },
  { value: "monthly", label: "Monthly", description: "Sales in the last month" },
  { value: "yearly", label: "Yearly", description: "Sales in the last 12 months" },
  { value: "custom", label: "Custom", description: "Sales in a date range you choose" },
];
const PERIOD_VALUES = PERIODS.map((period) => period.value);

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;

// Error message from a blob response (downloads), which axios doesn't parse.
const blobErrorMessage = async (error, fallback) => {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      return parsed.message || parsed.error || fallback;
    } catch {
      return fallback;
    }
  }
  return errorMessage(error, fallback);
};

function SummaryCard({ title, value, icon: Icon, loading, caption }) {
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
          <p className="animate-in fade-in-0 duration-300 motion-reduce:animate-none text-2xl font-semibold tabular-nums">{value}</p>
        )}
        {caption && <p className="mt-1 text-xs text-muted-foreground">{caption}</p>}
      </CardContent>
    </Card>
  );
}

export default function SalesReport() {
  // Period and applied range live in the URL (?period=custom&from=…&to=…),
  // with the page number, so refresh and Back keep the same report.
  const [searchParams, setSearchParams] = useSearchParams();
  const [currentPage, setCurrentPage] = usePageParam();

  const periodParam = searchParams.get("period");
  const activeTab = PERIOD_VALUES.includes(periodParam) ? periodParam : "daily";
  const isCustom = activeTab === "custom";
  const fromParam = searchParams.get("from") ?? "";
  const toParam = searchParams.get("to") ?? "";
  const appliedRange =
    isCustom && DATE_PATTERN.test(fromParam) && DATE_PATTERN.test(toParam)
      ? { startDate: fromParam, endDate: toParam }
      : null;
  const canLoad = !isCustom || appliedRange !== null;

  // The date inputs only change startDate/endDate. The custom report uses
  // appliedRange, which is set when the admin clicks Apply.
  const [startDate, setStartDate] = useState(fromParam);
  const [endDate, setEndDate] = useState(toParam);
  const [rangeErrors, setRangeErrors] = useState({});

  const [salesData, setSalesData] = useState(EMPTY_REPORT);
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [downloading, setDownloading] = useState(null);
  const downloadingRef = useRef(false);

  const today = storeToday();
  const periodInfo = PERIODS.find((period) => period.value === activeTab);

  const reportQuery = () => {
    const params = new URLSearchParams({ period: activeTab });
    if (isCustom) {
      params.set("startDate", appliedRange.startDate);
      params.set("endDate", appliedRange.endDate);
    }
    return params;
  };

  useEffect(() => {
    if (!canLoad) {
      setSalesData(EMPTY_REPORT);
      setStatus("ready");
      return;
    }
    // Set when the tab, page or range changes again, so a slow response for
    // the old request can't replace the data for the new one.
    let outdated = false;
    const fetchReports = async () => {
      setStatus("loading");
      try {
        const params = reportQuery();
        params.set("page", currentPage);
        params.set("limit", ITEMS_PER_PAGE);
        const response = await axiosInstance.get(`/admin/report?${params}`);
        if (outdated) return;
        setSalesData({ ...EMPTY_REPORT, ...response.data });
        setStatus("ready");
      } catch (error) {
        if (outdated) return;
        console.error("Error fetching sales report:", error);
        setLoadError(errorMessage(error, "We couldn't load the sales report."));
        setStatus("error");
      }
    };
    fetchReports();
    return () => {
      outdated = true;
    };
    // reportQuery only reads activeTab and appliedRange, which are listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, activeTab, appliedRange?.startDate, appliedRange?.endDate, reloadKey]);

  const selectPeriod = (value) => {
    if (value === activeTab) return;
    setRangeErrors({});
    if (value === "custom") {
      // Keep any dates already typed; nothing loads until Apply.
      setSearchParams({ period: "custom" });
    } else {
      setStartDate("");
      setEndDate("");
      setSearchParams(value === "daily" ? {} : { period: value });
    }
  };

  const handleApplyDateFilter = (event) => {
    event.preventDefault();
    const errors = {};
    if (!startDate) errors.startDate = "Choose a start date.";
    if (!endDate) errors.endDate = "Choose an end date.";
    if (startDate && endDate && startDate > endDate) {
      errors.endDate = "The end date must be on or after the start date.";
    }
    if (startDate > today) errors.startDate = "The start date can't be in the future.";
    if (endDate > today) errors.endDate = "The end date can't be in the future.";
    setRangeErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSearchParams({ period: "custom", from: startDate, to: endDate });
  };

  const downloadReport = async (format, mimeType, extension) => {
    if (!canLoad) {
      notify.error("Apply a date range first.");
      return;
    }
    if (downloadingRef.current) return;
    downloadingRef.current = true;
    setDownloading(format);
    try {
      const response = await axiosInstance.get(
        `/admin/download/report/${format}?${reportQuery()}`,
        { responseType: "blob" }
      );
      const periodPart = isCustom
        ? `${appliedRange.startDate}-to-${appliedRange.endDate}`
        : activeTab;
      saveAs(
        new Blob([response.data], { type: mimeType }),
        `cozway-sales-report-${periodPart}-${today}.${extension}`
      );
      notify.success(`Sales report downloaded as ${extension === "pdf" ? "PDF" : "Excel"}.`);
    } catch (error) {
      console.error(error);
      notify.error(await blobErrorMessage(error, "Failed to download the report."));
    } finally {
      downloadingRef.current = false;
      setDownloading(null);
    }
  };

  const handlePdfDownload = () => downloadReport("pdf", "application/pdf", "pdf");

  const handleXldownload = () =>
    downloadReport(
      "xl",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "xlsx"
    );

  // Back/Forward to another applied range: show its dates in the inputs.
  useEffect(() => {
    if (fromParam && toParam) {
      setStartDate(fromParam);
      setEndDate(toParam);
    }
  }, [fromParam, toParam]);

  // A ?page= past the end (e.g. an old link) goes to the last page.
  useEffect(() => {
    const lastPage = salesData.totalPage || 0;
    if (status === "ready" && lastPage > 0 && currentPage > lastPage) {
      setCurrentPage(lastPage);
    }
  }, [status, salesData.totalPage, currentPage, setCurrentPage]);

  const isLoading = status === "loading";
  const rows = salesData.salesReport ?? [];
  const totalEntries = salesData.totalSalesCount || 0;
  const totalPages = salesData.totalPage || 0;
  const showSummary = canLoad && status !== "error";
  const summaryCaption = appliedRange
    ? `${formatDate(appliedRange.startDate)} – ${formatDate(appliedRange.endDate)}`
    : periodInfo.description;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales report"
        description={
          appliedRange
            ? `Sales from ${formatDate(appliedRange.startDate)} to ${formatDate(appliedRange.endDate)}`
            : periodInfo.description
        }
        actions={
          <>
            <Button
              variant="outline"
              onClick={handlePdfDownload}
              disabled={!canLoad || downloading !== null}
            >
              {downloading === "pdf" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {downloading === "pdf" ? "Preparing PDF…" : "Download PDF"}
            </Button>
            <Button
              variant="outline"
              onClick={handleXldownload}
              disabled={!canLoad || downloading !== null}
            >
              {downloading === "xl" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {downloading === "xl" ? "Preparing Excel…" : "Download Excel"}
            </Button>
          </>
        }
      />

      {showSummary && (
        <section aria-label="Period summary" className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Orders"
            value={formatNumber(totalEntries)}
            icon={ShoppingBag}
            loading={isLoading}
            caption={summaryCaption}
          />
          <SummaryCard
            title="Sales amount"
            value={formatCurrency(salesData.totalOrderAmount)}
            icon={ReceiptText}
            loading={isLoading}
            caption={summaryCaption}
          />
          <SummaryCard
            title="Discounts given"
            value={formatCurrency(salesData.totalDiscount)}
            icon={Percent}
            loading={isLoading}
            caption={summaryCaption}
          />
        </section>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 border-b p-4 sm:flex-row sm:items-start sm:justify-between">
          <div
            role="group"
            aria-label="Report period"
            className="flex flex-wrap gap-2"
          >
            {PERIODS.map((period) => (
              <Button
                key={period.value}
                type="button"
                size="sm"
                variant={activeTab === period.value ? "default" : "outline"}
                aria-pressed={activeTab === period.value}
                onClick={() => selectPeriod(period.value)}
                className="transition-colors"
              >
                {period.label}
              </Button>
            ))}
          </div>

          {isCustom && (
            <form
              onSubmit={handleApplyDateFilter}
              className="flex flex-wrap items-start gap-3"
              noValidate
            >
              <FormField
                id="report-from"
                label="From"
                required
                error={rangeErrors.startDate}
                className="w-40"
              >
                <Input
                  type="date"
                  value={startDate}
                  max={endDate && endDate < today ? endDate : today}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    setRangeErrors((prev) => ({ ...prev, startDate: undefined }));
                  }}
                />
              </FormField>
              <FormField
                id="report-to"
                label="To"
                required
                error={rangeErrors.endDate}
                className="w-40"
              >
                <Input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  max={today}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    setRangeErrors((prev) => ({ ...prev, endDate: undefined }));
                  }}
                />
              </FormField>
              {/* Lines up with the inputs: label (14px) + gap (8px). */}
              <Button type="submit" className="mt-[22px]">
                Apply
              </Button>
            </form>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {!canLoad ? (
            <EmptyState
              icon={CalendarRange}
              title="Choose a date range"
              description="Pick a start and end date, then select Apply to see sales for that range."
              className="rounded-none border-0"
            />
          ) : status === "error" ? (
            <ErrorState
              title="Couldn't load the sales report"
              description={loadError}
              onRetry={() => setReloadKey((key) => key + 1)}
              className="rounded-none border-0"
            />
          ) : !isLoading && rows.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No sales in this period"
              description="Orders appear here once they're placed. Try a longer period or a different date range."
              className="rounded-none border-0"
              action={
                activeTab !== "yearly" && (
                  <Button variant="outline" onClick={() => selectPeriod("yearly")}>
                    Show the last 12 months
                  </Button>
                )
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden sm:table-cell">Date</TableHead>
                  <TableHead className="hidden md:table-cell">Payment method</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="pr-4 text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className={isLoading ? undefined : "animate-in fade-in-0 duration-300 motion-reduce:animate-none"}>
                {isLoading ? (
                  <TableSkeletonRows rows={5} columns={6} />
                ) : (
                  rows.map((sale) => (
                    <TableRow key={sale._id}>
                      <TableCell className="pl-4 font-medium">
                        <Link
                          to={`/admin/orders/${sale._id}`}
                          className="rounded-sm underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {sale.order_id ? `#${sale.order_id}` : "View order"}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-[14rem] truncate">
                          {sale.userId?.name ?? (
                            <span className="text-muted-foreground">Unknown customer</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap sm:table-cell">
                        {formatDate(sale.placed_at)}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {sale.payment_method}
                      </TableCell>
                      {/* Cancelled and returned items aren't counted, so the
                          row shows only what this order adds to the report. */}
                      <TableCell className="text-right tabular-nums">
                        {sale.counted_item_count}
                        {sale.counted_item_count !== sale.order_items?.length && (
                          <span className="text-muted-foreground">
                            {" "}
                            of {sale.order_items?.length}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="pr-4 text-right tabular-nums">
                        {formatCurrency(sale.counted_amount)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {canLoad && status !== "error" && totalEntries > 0 && (
          <CardFooter className="border-t p-4">
            <AdminPagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={totalEntries}
              pageSize={ITEMS_PER_PAGE}
              itemLabel="orders"
              className="w-full"
            />
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
