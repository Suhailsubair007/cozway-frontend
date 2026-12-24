import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notify } from "@/lib/notify";
import { Search, SearchX, Users } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  EmptyState,
  ErrorState,
  TableSkeletonRows,
} from "@/ReuseComponets/Admin/common/States";
import AdminPagination from "@/ReuseComponets/Admin/common/AdminPagination";
import { paginate, usePageParam } from "@/ReuseComponets/Admin/common/pagination";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import { formatDate, formatNumber } from "@/utils/format";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: "all", label: "All customers" },
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
];

// Name as the customer typed it; falls back to the email for accounts
// without a name.
const displayName = (user) => user?.name?.trim() || user?.email || "this customer";

const initialsOf = (user) =>
  (user.name?.trim() || user.email || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export default function UserList() {
  const [users, setUsers] = useState([]);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | error
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = usePageParam();

  // Block/unblock confirmation. The target is kept while the dialog closes so
  // its text doesn't change during the close animation.
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);

  const loadCustomers = useCallback(async () => {
    setLoadState("loading");
    try {
      const response = await axiosInstance.get("/admin/coustmers");
      setUsers(response.data.users ?? []);
      setLoadState("ready");
    } catch (error) {
      console.error("Error fetching customers:", error);
      setLoadState("error");
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      if (statusFilter === "active" && user.is_blocked) return false;
      if (statusFilter === "blocked" && !user.is_blocked) return false;
      if (!query) return true;
      return [user.name, user.email, user.phone].some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );
    });
  }, [users, search, statusFilter]);

  const { pageItems, totalPages, page: currentPage } = paginate(
    filteredUsers,
    page,
    PAGE_SIZE
  );

  // A new search or filter starts again from the first page.
  const resetToFirstPage = () => {
    if (page !== 1) setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    resetToFirstPage();
  };

  const openConfirm = (user) => {
    setConfirmTarget(user);
    setIsConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!confirmTarget || savingRef.current) return;
    savingRef.current = true;
    setIsSaving(true);

    const user = confirmTarget;
    const nextBlocked = !user.is_blocked;
    try {
      await axiosInstance.patch(`/admin/coustmers/${user._id}`, {
        is_blocked: nextBlocked,
      });
      setUsers((prev) =>
        prev.map((x) => (x._id === user._id ? { ...x, is_blocked: nextBlocked } : x))
      );
      notify.success(
        `${displayName(user)} has been ${nextBlocked ? "blocked" : "unblocked"}.`
      );
      setIsConfirmOpen(false);
    } catch (error) {
      console.error("Failed to update blocked status:", error);
      notify.error(
        error.response?.data?.message ||
          `Couldn't ${nextBlocked ? "block" : "unblock"} ${displayName(user)}. Try again.`
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const isBlocking = confirmTarget ? !confirmTarget.is_blocked : true;
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  const header = (
    <PageHeader
      title="Customers"
      description="View customer accounts and block or unblock their access to the store."
    />
  );

  if (loadState === "error") {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState
          title="Couldn't load customers"
          description="The customer list didn't load. Check your connection and try again."
          onRetry={loadCustomers}
        />
      </div>
    );
  }

  if (loadState === "ready" && users.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyState
          icon={Users}
          title="No customers yet"
          description="Customers appear here after they create an account on the store."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <Card>
        <CardHeader className="flex flex-col gap-3 space-y-0 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  resetToFirstPage();
                }}
                placeholder="Search name, email or phone"
                aria-label="Search customers"
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                resetToFirstPage();
              }}
            >
              <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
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
          </div>
          {loadState === "ready" && (
            <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              {formatNumber(filteredUsers.length)}{" "}
              {filteredUsers.length === 1 ? "customer" : "customers"}
            </p>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {loadState === "ready" && filteredUsers.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No customers match"
              description="Try a different name, email or phone number, or clear the filters."
              className="m-4"
              action={
                hasFilters && (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden md:table-cell">Phone</TableHead>
                  <TableHead className="hidden sm:table-cell">Joined</TableHead>
                  <TableHead>Status</TableHead>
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
                  <TableSkeletonRows rows={6} columns={5} />
                ) : (
                  pageItems.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {initialsOf(user)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 max-w-[16rem]">
                            <p className="truncate font-medium text-foreground">
                              {user.name?.trim() || "Unnamed customer"}
                            </p>
                            <p
                              className="truncate text-xs text-muted-foreground"
                              title={user.email}
                            >
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground md:table-cell">
                        {user.phone || "—"}
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={user.is_blocked ? "blocked" : "active"} />
                      </TableCell>
                      <TableCell className="text-right">
                        {user.is_blocked ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openConfirm(user)}
                            aria-label={`Unblock ${displayName(user)}`}
                          >
                            Unblock
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive transition-colors hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => openConfirm(user)}
                            aria-label={`Block ${displayName(user)}`}
                          >
                            Block
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {loadState === "ready" && filteredUsers.length > 0 && (
          <CardFooter className="border-t p-4">
            <AdminPagination
              className="w-full"
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={filteredUsers.length}
              pageSize={PAGE_SIZE}
              itemLabel="customers"
            />
          </CardFooter>
        )}
      </Card>

      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title={
          isBlocking
            ? `Block ${displayName(confirmTarget)}?`
            : `Unblock ${displayName(confirmTarget)}?`
        }
        description={
          isBlocking
            ? "They won't be able to sign in, use their cart or place orders until you unblock them."
            : "They'll be able to sign in and place orders again."
        }
        confirmLabel={
          isSaving
            ? isBlocking
              ? "Blocking…"
              : "Unblocking…"
            : isBlocking
              ? "Block customer"
              : "Unblock customer"
        }
        destructive={isBlocking}
        loading={isSaving}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
