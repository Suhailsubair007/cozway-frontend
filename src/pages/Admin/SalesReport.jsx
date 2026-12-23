import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import axiosInstance from "@/config/axiosConfig";
import { saveAs } from "file-saver";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Home,
  Download,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
// import { Home, ChevronRight } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const ITEMS_PER_PAGE = 5;

const EMPTY_REPORT = {
  salesReport: [],
  totalSalesCount: 0,
  totalOrderAmount: 0,
  totalDiscount: 0,
  totalPage: 0,
  page: 1,
};

export default function SalesReport() {
  const [activeTab, setActiveTab] = useState("daily");
  const [currentPage, setCurrentPage] = useState(1);
  // The date inputs only change startDate/endDate. The custom report uses
  // appliedRange, which is set when the admin clicks Apply.
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedRange, setAppliedRange] = useState(null);
  const [salesData, setSalesData] = useState(EMPTY_REPORT);

  const isCustom = activeTab === "custom";
  const canLoad = !isCustom || appliedRange !== null;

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
      return;
    }
    // Set when the tab, page or range changes again, so a slow response for
    // the old request can't replace the data for the new one.
    let outdated = false;
    const fetchReports = async () => {
      try {
        const params = reportQuery();
        params.set("page", currentPage);
        params.set("limit", ITEMS_PER_PAGE);
        const response = await axiosInstance.get(`/admin/report?${params}`);
        if (!outdated) setSalesData(response.data);
      } catch (error) {
        if (outdated) return;
        console.error("Error fetching sales report:", error);
        toast.error(
          error.response?.data?.message || "Failed to load the sales report."
        );
      }
    };
    fetchReports();
    return () => {
      outdated = true;
    };
    // reportQuery only reads activeTab and appliedRange, which are listed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, activeTab, appliedRange]);

  const tabContent = ["daily", "weekly", "monthly", "yearly", "custom"];

  const totalPages = salesData.totalPage || 0;
  const totalEntries = salesData.totalSalesCount || 0;
  const firstEntry = totalEntries === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const lastEntry = Math.min(currentPage * ITEMS_PER_PAGE, totalEntries);

  const handlePageChange = (pageNumber) => {
    if (pageNumber < 1 || pageNumber > totalPages) return;
    setCurrentPage(pageNumber);
  };

  const handleApplyDateFilter = () => {
    if (!startDate || !endDate) {
      toast.error("Choose both a start date and an end date.");
      return;
    }
    if (startDate > endDate) {
      toast.error("The start date must be before the end date.");
      return;
    }
    setCurrentPage(1);
    setAppliedRange({ startDate, endDate });
  };

  const downloadReport = async (format, mimeType, fileName) => {
    if (!canLoad) {
      toast.error("Apply a date range first.");
      return;
    }
    try {
      const response = await axiosInstance.get(
        `/admin/download/report/${format}?${reportQuery()}`,
        { responseType: "blob" }
      );
      saveAs(new Blob([response.data], { type: mimeType }), fileName);
    } catch (error) {
      console.error(error);
      toast.error("Failed to download the report.");
    }
  };

  const handlePdfDownload = () =>
    downloadReport("pdf", "application/pdf", "SALES REPORT.pdf");

  const handleXldownload = () =>
    downloadReport(
      "xl",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "SalesReport.xlsx"
    );

  return (
    <div className="container mx-auto py-10 px-4 sm:px-6 lg:px-8 h-screen">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              href="/admin/dashboard"
              className="flex items-center"
            >
              <Home className="h-4 w-4 mr-2" />
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Sales Report</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold mb-6">Sales Report</h1>

        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-3">Report Settings</h2>
          <div className="flex gap-2 mb-4">
            {tabContent.map((tab) => (
              <Button
                key={tab}
                variant={activeTab === tab ? "default" : "outline"}
                onClick={() => {
                  setActiveTab(tab);
                  setCurrentPage(1);
                  if (tab !== "custom") {
                    setStartDate("");
                    setEndDate("");
                    setAppliedRange(null);
                  }
                }}
              >
                {tab}
              </Button>
            ))}
          </div>
          {activeTab === "custom" && (
            <div className="flex items-center gap-2 mb-4">
              <input
                type="date"
                className="border rounded p-2"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <span>to</span>
              <input
                type="date"
                className="border rounded p-2"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <Button onClick={handleApplyDateFilter}>Apply</Button>
            </div>
          )}
          {isCustom && !appliedRange && (
            <p className="text-sm text-gray-600 mb-4">
              Choose a start and end date, then click Apply.
            </p>
          )}
        </div>

        {/* Sales Table */}
        <div className="bg-white rounded-lg border mb-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Payment Method</TableHead>
                <TableHead>Products</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {salesData &&
                salesData?.salesReport.map((sale) => (
                  <TableRow key={sale._id}>
                    <TableCell>{sale.userId?.name ?? "Deleted user"}</TableCell>
                    <TableCell>
                      {new Date(sale.placed_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{sale.payment_method}</TableCell>
                    {/* Cancelled and returned items aren't counted, so the
                        row shows only what this order adds to the report. */}
                    <TableCell>
                      {sale.counted_item_count}
                      {sale.counted_item_count !== sale.order_items.length && (
                        <span className="text-gray-500">
                          {" "}
                          of {sale.order_items.length}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      ₹{sale.counted_amount.toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              <TableRow className="bg-gray-100 font-medium">
                <TableCell colSpan={4}>Total Order Amount</TableCell>
                <TableCell className="text-right">
                  ₹{salesData.totalOrderAmount.toFixed(2)}
                </TableCell>
              </TableRow>
              <TableRow className="bg-gray-100 font-medium">
                <TableCell colSpan={4}>Total Discount</TableCell>
                <TableCell className="text-right">
                  ₹{salesData.totalDiscount.toFixed(2)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-gray-700">
            Showing {firstEntry} to {lastEntry} of {totalEntries} entries
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Button
                key={page}
                variant={currentPage === page ? "default" : "outline"}
                onClick={() => handlePageChange(page)}
              >
                {page}
              </Button>
            ))}
            <Button
              variant="outline"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Download Buttons */}
        <div className="flex justify-end gap-4">
          <Button
            onClick={handlePdfDownload}
            className="bg-emerald-500 hover:bg-emerald-600"
          >
            <Download className="mr-2 h-4 w-4" />
            Download as PDF
          </Button>
          <Button
            onClick={handleXldownload}
            className="bg-blue-500 hover:bg-blue-600"
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Download as Excel
          </Button>
        </div>
      </div>
    </div>
  );
}
