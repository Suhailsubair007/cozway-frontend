/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  BarChart3,
  Clock,
  IndianRupee,
  ShoppingBag,
  Users,
} from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import { EmptyState, ErrorState } from "@/ReuseComponets/Admin/common/States";
import { formatCurrency, formatNumber } from "@/utils/format";

const EMPTY_STATS = {
  totalOrders: 0,
  totalUsers: 0,
  totalPendingOrders: 0,
  totalOrderRevenue: 0,
  monthlySalesData: [],
  yearlySalesData: [],
};

const EMPTY_BEST_SELLING = { topProducts: [], topCategories: [] };

const SALES_CHART_CONFIG = {
  sales: { label: "Sales", color: "hsl(var(--chart-2))" },
  customers: { label: "Customers", color: "hsl(var(--chart-1))" },
};

const PRODUCTS_CHART_CONFIG = {
  totalQuantity: { label: "Units sold", color: "hsl(var(--chart-2))" },
};

const CATEGORIES_CHART_CONFIG = {
  totalQuantity: { label: "Units sold", color: "hsl(var(--chart-3))" },
};

const compactCurrency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

// "2025-11" -> "Nov 25" (axis) or "November 2025" (select, tooltip). Built
// from the parts so the browser's time zone can't shift it to another month.
const monthLabel = (value, style = "short") => {
  const [year, month] = String(value).split("-").map(Number);
  if (!year || !month) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    month: style === "short" ? "short" : "long",
    year: style === "short" ? "2-digit" : "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 15)));
};

const truncate = (text, max = 18) => {
  const value = String(text ?? "");
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;

// Tooltip row: colour swatch, series label and the formatted value.
const tooltipRow = (config, formatValue) =>
  function TooltipRow(value, name) {
    return (
      <>
        <div
          className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
          style={{ backgroundColor: `var(--color-${name})` }}
        />
        <div className="flex flex-1 items-center justify-between gap-4 leading-none">
          <span className="text-muted-foreground">{config[name]?.label ?? name}</span>
          <span className="font-mono font-medium tabular-nums text-foreground">
            {formatValue(value, name)}
          </span>
        </div>
      </>
    );
  };

function StatCard({ title, value, icon: Icon, to, hint, loading }) {
  return (
    <Link
      to={to}
      className="group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full transition-colors group-hover:bg-accent/50">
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
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

function ChartSkeleton({ className = "h-[280px] sm:h-[360px]" }) {
  return <Skeleton className={`w-full ${className}`} />;
}

// Horizontal bar chart of the ten best sellers, names cut to fit the axis
// with the full name in the tooltip.
function BestSellingChart({ data, nameKey, config, loading, emptyTitle, emptyDescription }) {
  if (loading) return <ChartSkeleton className="h-[300px]" />;
  if (!data.length) {
    return (
      <EmptyState
        icon={BarChart3}
        title={emptyTitle}
        description={emptyDescription}
        className="h-[300px] border-0"
      />
    );
  }
  return (
    <ChartContainer config={config} className="animate-in fade-in-0 duration-300 motion-reduce:animate-none aspect-auto h-[300px] w-full">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
        <YAxis
          dataKey={nameKey}
          type="category"
          width={130}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => truncate(value)}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={tooltipRow(config, (value) => formatNumber(value))}
            />
          }
        />
        <Bar dataKey="totalQuantity" fill="var(--color-totalQuantity)" radius={4} maxBarSize={22} />
      </BarChart>
    </ChartContainer>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [statsStatus, setStatsStatus] = useState("loading");
  const [statsError, setStatsError] = useState("");
  const [bestSelling, setBestSelling] = useState(EMPTY_BEST_SELLING);
  const [bestStatus, setBestStatus] = useState("loading");
  const [bestError, setBestError] = useState("");
  const [selectedView, setSelectedView] = useState("monthly");
  const [selectedPeriod, setSelectedPeriod] = useState("all");

  const fetchStats = useCallback(async () => {
    setStatsStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/data");
      setStats({ ...EMPTY_STATS, ...response.data });
      setStatsStatus("ready");
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setStatsError(errorMessage(error, "We couldn't load the store totals."));
      setStatsStatus("error");
    }
  }, []);

  const fetchBestSelling = useCallback(async () => {
    setBestStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/topselling");
      setBestSelling({ ...EMPTY_BEST_SELLING, ...response.data });
      setBestStatus("ready");
    } catch (error) {
      console.error("Failed to fetch best selling data:", error);
      setBestError(errorMessage(error, "We couldn't load the best sellers."));
      setBestStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchBestSelling();
  }, [fetchStats, fetchBestSelling]);

  const isMonthly = selectedView === "monthly";
  const periodKey = isMonthly ? "month" : "year";
  const sourceData = useMemo(
    () => (isMonthly ? stats.monthlySalesData : stats.yearlySalesData) ?? [],
    [isMonthly, stats.monthlySalesData, stats.yearlySalesData]
  );
  const chartData = useMemo(
    () =>
      selectedPeriod === "all"
        ? sourceData
        : sourceData.filter((item) => String(item[periodKey]) === selectedPeriod),
    [sourceData, selectedPeriod, periodKey]
  );

  const statsLoading = statsStatus === "loading";
  const bestLoading = bestStatus === "loading";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        breadcrumbs={[]}
        description="All-time store performance. Failed payments and cancelled or returned items aren't counted as sales."
      />

      {statsStatus === "error" ? (
        <ErrorState
          title="Couldn't load the dashboard"
          description={statsError}
          onRetry={fetchStats}
        />
      ) : (
        <>
          <section aria-label="Store totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total revenue"
              value={formatCurrency(stats.totalOrderRevenue)}
              icon={IndianRupee}
              to="/admin/report"
              hint="All time"
              loading={statsLoading}
            />
            <StatCard
              title="Orders"
              value={formatNumber(stats.totalOrders)}
              icon={ShoppingBag}
              to="/admin/orders"
              hint="All time"
              loading={statsLoading}
            />
            <StatCard
              title="Customers"
              value={formatNumber(stats.totalUsers)}
              icon={Users}
              to="/admin/customers"
              hint="Registered accounts"
              loading={statsLoading}
            />
            <StatCard
              title="Pending orders"
              value={formatNumber(stats.totalPendingOrders)}
              icon={Clock}
              to="/admin/orders"
              hint="With items waiting to ship"
              loading={statsLoading}
            />
          </section>

          <Card>
            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="text-base font-semibold">Sales and customers</CardTitle>
                <CardDescription>
                  Sales amount and number of buying customers per {isMonthly ? "month" : "year"}.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Select
                  value={selectedView}
                  onValueChange={(view) => {
                    // A month like "2025-11" doesn't exist in the yearly data
                    // (and a year doesn't in the monthly), so start from "all".
                    setSelectedView(view);
                    setSelectedPeriod("all");
                  }}
                  disabled={statsLoading}
                >
                  <SelectTrigger className="w-[8.5rem]" aria-label="Group by">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={selectedPeriod}
                  onValueChange={setSelectedPeriod}
                  disabled={statsLoading || sourceData.length === 0}
                >
                  <SelectTrigger className="w-[11rem]" aria-label="Period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {isMonthly ? "All months" : "All years"}
                    </SelectItem>
                    {sourceData.map((item) => {
                      const value = String(item[periodKey]);
                      return (
                        <SelectItem key={value} value={value}>
                          {isMonthly ? monthLabel(value, "long") : value}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <ChartSkeleton />
              ) : chartData.length === 0 ? (
                <EmptyState
                  icon={BarChart3}
                  title="No sales yet"
                  description="Sales and customer numbers appear here once orders are placed."
                  className="h-[280px] border-0 sm:h-[360px]"
                  action={
                    <Button asChild variant="outline">
                      <Link to="/admin/orders">View orders</Link>
                    </Button>
                  }
                />
              ) : (
                <ChartContainer
                  config={SALES_CHART_CONFIG}
                  className="animate-in fade-in-0 duration-300 motion-reduce:animate-none aspect-auto h-[280px] w-full sm:h-[360px]"
                >
                  <BarChart data={chartData} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey={periodKey}
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      tickFormatter={(value) => (isMonthly ? monthLabel(value) : value)}
                    />
                    <YAxis
                      yAxisId="sales"
                      orientation="left"
                      width={64}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => compactCurrency.format(value)}
                    />
                    <YAxis
                      yAxisId="customers"
                      orientation="right"
                      width={40}
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip
                      cursor={false}
                      content={
                        <ChartTooltipContent
                          labelFormatter={(value) =>
                            isMonthly ? monthLabel(value, "long") : value
                          }
                          formatter={tooltipRow(SALES_CHART_CONFIG, (value, name) =>
                            name === "sales" ? formatCurrency(value) : formatNumber(value)
                          )}
                        />
                      }
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar
                      yAxisId="sales"
                      dataKey="sales"
                      fill="var(--color-sales)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                    <Bar
                      yAxisId="customers"
                      dataKey="customers"
                      fill="var(--color-customers)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {bestStatus === "error" ? (
        <ErrorState
          title="Couldn't load best sellers"
          description={bestError}
          onRetry={fetchBestSelling}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Best-selling products</CardTitle>
              <CardDescription>Top 10 by units sold, all time.</CardDescription>
            </CardHeader>
            <CardContent>
              <BestSellingChart
                data={bestSelling.topProducts ?? []}
                nameKey="name"
                config={PRODUCTS_CHART_CONFIG}
                loading={bestLoading}
                emptyTitle="No product sales yet"
                emptyDescription="Your best-selling products will show here."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">Best-selling categories</CardTitle>
              <CardDescription>Top categories by units sold, all time.</CardDescription>
            </CardHeader>
            <CardContent>
              <BestSellingChart
                data={bestSelling.topCategories ?? []}
                nameKey="categoryName"
                config={CATEGORIES_CHART_CONFIG}
                loading={bestLoading}
                emptyTitle="No category sales yet"
                emptyDescription="Your best-selling categories will show here."
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
