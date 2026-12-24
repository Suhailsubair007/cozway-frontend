import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layers, Pencil, Plus, Search, SearchX } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import { errorMessage } from "@/ReuseComponets/Admin/category/categorySchema";
import { formatNumber } from "@/utils/format";

const PAGE_SIZE = 10;
const COLUMNS = 5;

// Categories list (/admin/categories): search, list/unlist, edit, product
// counts. Adding a category has its own page. The API returns every
// category, so search and paging happen here.
export default function Categories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [search, setSearch] = useState("");
  const [page, setPage] = usePageParam();
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const [unlistTarget, setUnlistTarget] = useState(null);

  const fetchCategories = useCallback(async () => {
    setStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/categories");
      setCategories(Array.isArray(response.data) ? response.data : []);
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching categories:", error);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (category) =>
        category.name?.toLowerCase().includes(term) ||
        category.description?.toLowerCase().includes(term)
    );
  }, [categories, search]);

  const { pageItems, totalPages, page: currentPage } = paginate(
    filtered,
    page,
    PAGE_SIZE
  );

  const handleSearchChange = (event) => {
    setSearch(event.target.value);
    if (page !== 1) setPage(1);
  };

  const setPending = (id, isPending) =>
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (isPending) next.add(id);
      else next.delete(id);
      return next;
    });

  const updateStatus = async (category, isActive) => {
    setPending(category._id, true);
    try {
      await axiosInstance.patch(`/admin/categories/${category._id}`, {
        is_active: isActive,
      });
      setCategories((prev) =>
        prev.map((item) =>
          item._id === category._id ? { ...item, is_active: isActive } : item
        )
      );
      notify.success(
        `"${category.name}" ${isActive ? "listed" : "unlisted"}`
      );
      return true;
    } catch (error) {
      console.error("Error updating category status:", error);
      notify.error(
        errorMessage(error, `Couldn't ${isActive ? "list" : "unlist"} "${category.name}".`)
      );
      return false;
    } finally {
      setPending(category._id, false);
    }
  };

  // Listing is instant; unlisting hides products from the store, so it asks first.
  const handleSwitch = (category, nextActive) => {
    if (nextActive) updateStatus(category, true);
    else setUnlistTarget(category);
  };

  const confirmUnlist = async () => {
    if (!unlistTarget) return;
    await updateStatus(unlistTarget, false);
    setUnlistTarget(null);
  };

  const addButton = (
    <Button asChild>
      <Link to="/admin/categories/add">
        <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
        Add category
      </Link>
    </Button>
  );

  const renderBody = () => {
    if (status === "error") {
      return (
        <ErrorState
          className="m-4 border-0"
          title="Couldn't load categories"
          onRetry={fetchCategories}
        />
      );
    }

    if (status === "ready" && categories.length === 0) {
      return (
        <EmptyState
          className="m-4 border-0"
          icon={Layers}
          title="No categories yet"
          description="Create a category to start organizing your products."
          action={addButton}
        />
      );
    }

    if (status === "ready" && filtered.length === 0) {
      return (
        <EmptyState
          className="m-4 border-0"
          icon={SearchX}
          title="No matching categories"
          description={`No categories match "${search.trim()}".`}
          action={
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear search
            </Button>
          }
        />
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Category</TableHead>
            <TableHead className="hidden md:table-cell">Description</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Products</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-16 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody
          className={
            status === "ready"
              ? "animate-in fade-in-0 duration-300 motion-reduce:animate-none"
              : undefined
          }
        >
          {status === "loading" ? (
            <TableSkeletonRows rows={5} columns={COLUMNS} />
          ) : (
            pageItems.map((category) => (
              <TableRow key={category._id}>
                <TableCell className="py-3">
                  <div className="flex items-center gap-3">
                    <ImageWithFallback
                      src={category.image}
                      alt=""
                      width={36}
                      className="h-12 w-9 shrink-0 rounded-md border"
                      fallbackIcon={Layers}
                    />
                    <div className="min-w-0">
                      <p className="font-medium">{category.name}</p>
                      <p className="text-xs text-muted-foreground sm:hidden">
                        {formatNumber(category.productCount ?? 0)}{" "}
                        {category.productCount === 1 ? "product" : "products"}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden max-w-md md:table-cell">
                  <p
                    className="truncate text-muted-foreground"
                    title={category.description}
                  >
                    {category.description || "—"}
                  </p>
                </TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">
                  <p className="font-medium">{formatNumber(category.productCount ?? 0)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatNumber(category.listedProductCount ?? 0)} listed
                  </p>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={Boolean(category.is_active)}
                      onCheckedChange={(next) => handleSwitch(category, next)}
                      disabled={pendingIds.has(category._id)}
                      aria-label={
                        category.is_active
                          ? `Unlist ${category.name}`
                          : `List ${category.name}`
                      }
                    />
                    <StatusBadge status={category.is_active ? "listed" : "unlisted"} />
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <IconButton
                    label="Edit category"
                    onClick={() =>
                      navigate(`/admin/categories/edit/${category._id}`)
                    }
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Group products so customers can browse and filter the store."
        breadcrumbs={[{ label: "Categories" }]}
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
              placeholder="Search categories"
              aria-label="Search categories"
              className="pl-9"
              disabled={status !== "ready" || categories.length === 0}
            />
          </div>
          {status === "ready" && categories.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {formatNumber(categories.length)}{" "}
              {categories.length === 1 ? "category" : "categories"}
            </p>
          )}
        </CardHeader>

        <CardContent className="p-0">{renderBody()}</CardContent>

        {status === "ready" && filtered.length > 0 && (
          <CardFooter className="border-t p-4">
            <AdminPagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              itemLabel="categories"
              className="w-full"
            />
          </CardFooter>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(unlistTarget)}
        onOpenChange={(open) => !open && setUnlistTarget(null)}
        title={unlistTarget ? `Unlist "${unlistTarget.name}"?` : "Unlist category?"}
        description="Its products will be hidden from the store until you list it again."
        confirmLabel="Unlist"
        loading={Boolean(unlistTarget && pendingIds.has(unlistTarget._id))}
        onConfirm={confirmUnlist}
      />
    </div>
  );
}
