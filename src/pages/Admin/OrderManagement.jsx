import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ReturnRequestModal } from "@/ReuseComponets/Admin/ReturnRequestModal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Package,
  Eye,
  ChevronRight,
  Home,
  CheckCircle,
  XCircle,
} from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from "sonner";

export default function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedReturnRequest, setSelectedReturnRequest] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrders(currentPage);
  }, [currentPage]);

  const fetchOrders = async (page) => {
    try {
      const response = await axiosInstance.get(
        `/admin/orders?page=${page}&limit=6`
      );
      setOrders(response.data.orders);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch orders. Please try again.");
    }
  };

  const handlePageChange = (newPage) => {
    // Previous on the first page / Next on the last page do nothing.
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
  };

  // A return request the admin can answer: only delivered items can be
  // returned (the backend refuses the rest).
  const isOpenReturnRequest = (item) =>
    item.order_status === "delivered" &&
    item.return_request.is_requested &&
    !item.return_request.is_response_send;

  const hasReturnRequest = (order) => {
    return order.order_items.some(isOpenReturnRequest);
  };

  const handleReturnRequestClick = (order) => {
    const returnRequestItem = order.order_items.find(isOpenReturnRequest);
    if (returnRequestItem) {
      setSelectedReturnRequest(returnRequestItem.return_request);
      setSelectedOrderId(order._id);
      setSelectedItemId(returnRequestItem._id);
      setIsModalOpen(true);
    }
  };

  const handleApproveReturn = async () => {
    await handleReturnResponse(true);
  };

  const handleRejectReturn = async () => {
    await handleReturnResponse(false);
  };

  const handleReturnResponse = async (isApproved) => {
    // Ignore double clicks while the first request is still running.
    if (isSubmittingReturn) return;
    setIsSubmittingReturn(true);
    try {
      const response = await axiosInstance.post(
        `/admin/orders/${selectedOrderId}/return-response`,
        {
          itemId: selectedItemId,
          isApproved,
        }
      );

      if (response.data.success) {
        toast.success(
          `Return request ${isApproved ? "approved" : "rejected"} successfully`
        );
        setIsModalOpen(false);
        fetchOrders(currentPage);
      } else {
        toast.error("Failed to process return request");
      }
    } catch (error) {
      console.error("Error processing return request:", error);
      toast.error(
        error.response?.data?.message ||
          "An error occurred while processing the return request"
      );
      // e.g. it was already answered in another tab: show the current state.
      setIsModalOpen(false);
      fetchOrders(currentPage);
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  return (
    <div className="container mx-auto py-10 px-4 sm:px-6 lg:px-8 h-screen">
      <nav className="flex items-center gap-2 text-sm text-gray-600 mb-4">
        <a
          href="/admin/dashboard"
          className="flex items-center hover:text-gray-900"
        >
          <Home className="h-4 w-4" />
          <span className="ml-1">Dashboard</span>
        </a>
        <ChevronRight className="h-4 w-4" />
        <span className="text-gray-900 font-medium">Orders</span>
      </nav>
      <h1 className="text-2xl font-bold mb-6">Orders Management</h1>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[150px] sm:w-[200px]">ORDER ID</TableHead>
              <TableHead className="min-w-[200px]">CUSTOMER</TableHead>
              <TableHead className="hidden sm:table-cell">DATE</TableHead>
              <TableHead>TOTAL</TableHead>
              <TableHead>RETURN REQUEST</TableHead>
              <TableHead className="text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order._id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{order.order_id}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">
                      {order.userId?.name ?? "Deleted customer"}
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {order.userId?.email}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  {new Date(order.placed_at)?.toLocaleDateString()}
                </TableCell>
                <TableCell>
                  {order.total_price_with_discount.toFixed(2)}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleReturnRequestClick(order)}
                    className={
                      hasReturnRequest(order)
                        ? "text-green-500"
                        : "text-red-500"
                    }
                  >
                    {hasReturnRequest(order) ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <XCircle className="h-5 w-5" />
                    )}
                  </Button>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      onClick={() => navigate(`/admin/new/${order._id}`)}
                      variant="outline"
                      size="icon"
                    >
                      <Eye className="h-4 w-4" />
                      <span className="sr-only">View Details</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pagination className="mt-8">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              onClick={() => handlePageChange(currentPage - 1)}
              aria-disabled={currentPage <= 1}
              className={
                currentPage <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"
              }
            />
          </PaginationItem>
          {[...Array(totalPages)].map((_, index) => (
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
              aria-disabled={currentPage >= totalPages}
              className={
                currentPage >= totalPages
                  ? "pointer-events-none opacity-50"
                  : "cursor-pointer"
              }
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>

      <ReturnRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        returnRequest={selectedReturnRequest || { reason: "", comment: "" }}
        onApprove={handleApproveReturn}
        onReject={handleRejectReturn}
        isSubmitting={isSubmittingReturn}
      />
    </div>
  );
}
