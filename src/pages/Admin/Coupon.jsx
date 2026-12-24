/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, SearchX, Ticket, Trash2 } from "lucide-react";
import { notify } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AdminCouponModal from "@/ReuseComponets/Admin/AdminCouponModal";
import AdminEditCouponModal from "@/ReuseComponets/Admin/AdminEditCoupenModal";
import PageHeader from "@/ReuseComponets/Admin/common/PageHeader";
import AdminPagination from "@/ReuseComponets/Admin/common/AdminPagination";
import { paginate, usePageParam } from "@/ReuseComponets/Admin/common/pagination";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import {
  EmptyState,
  ErrorState,
  TableSkeletonRows,
} from "@/ReuseComponets/Admin/common/States";
import axiosInstance from "@/config/axiosConfig";
import { formatCurrency, formatNumber } from "@/utils/format";
import { formatStoreDate, storeToday, toStoreDateInput } from "@/utils/storeDate";

const PAGE_SIZE = 10;
const COLUMN_COUNT = 8;

// A coupon works until the end of its last day in India.
const isExpired = (coupon) =>
  toStoreDateInput(coupon.expiration_date) < storeToday();

// Total uses across all customers.
const timesUsed = (coupon) =>
  (coupon.users_applied ?? []).reduce(
    (sum, entry) => sum + (Number(entry.used_count) || 0),
    0
  );

function CouponTableHead() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead className="pl-4">Code</TableHead>
        <TableHead>Discount</TableHead>
        <TableHead className="text-right">Min. purchase</TableHead>
        <TableHead className="text-right">Uses per customer</TableHead>
        <TableHead className="text-right">Times used</TableHead>
        <TableHead>Valid until</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="pr-4 text-right">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

function DiscountCell({ coupon }) {
  if (coupon.discount_type === "percentage") {
    return (
      <div>
        <span className="font-medium tabular-nums">{coupon.discount_value}%</span>
        {coupon.max_discount_amount ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            up to {formatCurrency(coupon.max_discount_amount)}
          </p>
        ) : null}
      </div>
    );
  }
  return (
    <span className="font-medium tabular-nums">
      {formatCurrency(coupon.discount_value)}
    </span>
  );
}

export default function Coupon() {
  const [coupons, setCoupons] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [search, setSearch] = useState("");
  const [page, setPage] = usePageParam();
  const [isAddOpen, setIsAddOpen] = useState(false);
  // The selected coupon stays set while a dialog closes, so its title and
  // fields don't blank out during the closing animation.
  const [couponToEdit, setCouponToEdit] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [couponToDelete, setCouponToDelete] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // `silent` refreshes after a change without swapping the table for skeletons.
  const fetchCoupons = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/getCoupon");
      setCoupons(response.data.coupons ?? []);
      setStatus("ready");
    } catch (error) {
      console.error(error);
      if (silent) {
        notify.error(error.response?.data?.message || "Couldn't refresh the coupons.");
      } else {
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const filtered = useMemo(() => {
    const term = search.trim().toUpperCase();
    if (!term) return coupons;
    return coupons.filter((coupon) =>
      String(coupon.code ?? "").toUpperCase().includes(term)
    );
  }, [coupons, search]);

  const { pageItems, totalPages, page: currentPage } = paginate(
    filtered,
    page,
    PAGE_SIZE
  );

  const activeCount = useMemo(
    () => coupons.filter((coupon) => !isExpired(coupon)).length,
    [coupons]
  );

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    if (page !== 1) setPage(1);
  };

  const openEdit = (coupon) => {
    setCouponToEdit(coupon);
    setIsEditOpen(true);
  };

  const openDelete = (coupon) => {
    setCouponToDelete(coupon);
    setIsDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!couponToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await axiosInstance.delete(`/admin/deleteCoupon/${couponToDelete._id}`);
      notify.success(`Coupon ${couponToDelete.code} deleted`);
      setIsDeleteOpen(false);
      fetchCoupons({ silent: true });
    } catch (error) {
      console.error(error);
      notify.error(error.response?.data?.message || "Couldn't delete the coupon. Try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const addButton = (
    <Button onClick={() => setIsAddOpen(true)}>
      <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
      Add coupon
    </Button>
  );

  const hasRows = status === "ready" && filtered.length > 0;

  const renderContent = () => {
    if (status === "loading") {
      return (
        <Table>
          <CouponTableHead />
          <TableBody>
            <TableSkeletonRows rows={5} columns={COLUMN_COUNT} />
          </TableBody>
        </Table>
      );
    }

    if (status === "error") {
      return (
        <ErrorState
          className="rounded-none border-0"
          title="Couldn't load coupons"
          onRetry={() => fetchCoupons()}
        />
      );
    }

    if (coupons.length === 0) {
      return (
        <EmptyState
          className="rounded-none border-0"
          icon={Ticket}
          title="No coupons yet"
          description="Create a code that customers can apply at checkout."
          action={addButton}
        />
      );
    }

    if (filtered.length === 0) {
      return (
        <EmptyState
          className="rounded-none border-0"
          icon={SearchX}
          title={`No coupons match "${search.trim()}"`}
          description="Check the spelling or search for another code."
          action={
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear search
            </Button>
          }
        />
      );
    }

    return (
      <div className="animate-in fade-in-0 duration-300 motion-reduce:animate-none">
        <Table>
          <CouponTableHead />
          <TableBody>
            {pageItems.map((coupon) => (
              <TableRow key={coupon._id}>
                <TableCell className="max-w-[16rem] pl-4">
                  <p className="font-mono font-medium">{coupon.code}</p>
                  {coupon.description && (
                    <p
                      className="truncate text-xs text-muted-foreground"
                      title={coupon.description}
                    >
                      {coupon.description}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  <DiscountCell coupon={coupon} />
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(coupon.min_purchase_amount)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {coupon.usage_limit ? formatNumber(coupon.usage_limit) : "No limit"}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(timesUsed(coupon))}
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {formatStoreDate(coupon.expiration_date)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={isExpired(coupon) ? "expired" : "active"} />
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex justify-end gap-1">
                    <IconButton
                      label={`Edit coupon ${coupon.code}`}
                      onClick={() => openEdit(coupon)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Delete coupon ${coupon.code}`}
                      tone="danger"
                      onClick={() => openDelete(coupon)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Coupons"
        description="Discount codes customers can apply at checkout."
        actions={addButton}
      />

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search by code"
              aria-label="Search coupons by code"
              className="pl-9"
              disabled={status !== "ready" || coupons.length === 0}
            />
          </div>
          {status === "ready" && coupons.length > 0 && (
            <p className="text-sm text-muted-foreground tabular-nums">
              {formatNumber(activeCount)} active · {formatNumber(coupons.length)} total
            </p>
          )}
        </CardHeader>
        <CardContent className="p-0">{renderContent()}</CardContent>
        {hasRows && (
          <CardFooter className="border-t p-4">
            <AdminPagination
              className="w-full"
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              itemLabel="coupons"
            />
          </CardFooter>
        )}
      </Card>

      <AdminCouponModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCouponAdded={() => fetchCoupons({ silent: true })}
      />

      <AdminEditCouponModal
        isOpen={isEditOpen}
        coupon={couponToEdit}
        onClose={() => setIsEditOpen(false)}
        onCouponEdited={() => fetchCoupons({ silent: true })}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={`Delete coupon ${couponToDelete?.code ?? ""}?`}
        description="Customers won't be able to use this code any more. This can't be undone."
        confirmLabel={isDeleting ? "Deleting…" : "Delete coupon"}
        destructive
        loading={isDeleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
