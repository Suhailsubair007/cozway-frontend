import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Pencil, Plus, ShoppingBag } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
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
import { usePageParam } from "@/ReuseComponets/Admin/common/pagination";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import StatusBadge from "@/ReuseComponets/Admin/common/StatusBadge";
import IconButton from "@/ReuseComponets/Admin/common/IconButton";
import ImageWithFallback from "@/ReuseComponets/Admin/common/ImageWithFallback";
import {
  COLOR_OPTIONS,
  FABRIC_OPTIONS,
  colorSwatch,
  optionLabel,
} from "@/utils/productOptions";
import { formatCurrency, formatNumber } from "@/utils/format";

const PAGE_SIZE = 10;
const COLUMNS = 5;
const LOW_STOCK = 5;

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.response?.data?.error || fallback;

const toRow = (product) => ({
  id: product._id,
  name: product.name,
  category: product.category,
  fabric: product.fabric ? optionLabel(FABRIC_OPTIONS, product.fabric) : null,
  swatch: colorSwatch(product.color),
  color: product.color ? optionLabel(COLOR_OPTIONS, product.color) : null,
  price: Number(product.price) || 0,
  offerPrice: Number(product.offerPrice) || 0,
  totalStock: Number(product.totalStock) || 0,
  image: product.images?.[0] ?? null,
  isListed: Boolean(product.is_active),
});

// Products list (/admin/product). The API pages the list, so the page number
// lives in the URL (?page=2) and is sent to the server.
export default function Products() {
  const navigate = useNavigate();
  const [page, setPage] = usePageParam();
  const [products, setProducts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const [unlistTarget, setUnlistTarget] = useState(null);

  useEffect(() => {
    let ignore = false;
    const fetchProducts = async () => {
      setStatus("loading");
      try {
        const response = await axiosInstance.get(
          `/admin/get_product/?page=${page}&limit=${PAGE_SIZE}`
        );
        if (ignore) return;
        const data = response.data ?? {};
        setProducts((data.products ?? []).map(toRow));
        setTotalPages(Math.max(Number(data.totalPages) || 1, 1));
        setTotalProducts(Number(data.totalProducts) || 0);
        setStatus("ready");
      } catch (error) {
        if (ignore) return;
        console.error("Error fetching products:", error);
        setStatus("error");
      }
    };
    fetchProducts();
    return () => {
      ignore = true;
    };
  }, [page, reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  const setPending = (id, isPending) =>
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (isPending) next.add(id);
      else next.delete(id);
      return next;
    });

  const updateListing = async (product, isListed) => {
    setPending(product.id, true);
    try {
      await axiosInstance.patch(`/admin/get_product/${product.id}`, {
        is_active: isListed,
      });
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? { ...item, isListed } : item))
      );
      notify.success(`"${product.name}" ${isListed ? "listed" : "unlisted"}`);
    } catch (error) {
      console.error("Error updating product listing:", error);
      notify.error(
        errorMessage(error, `Couldn't ${isListed ? "list" : "unlist"} "${product.name}".`)
      );
    } finally {
      setPending(product.id, false);
    }
  };

  // Listing is instant; unlisting hides the product from the store, so it asks first.
  const handleSwitch = (product, nextListed) => {
    if (nextListed) updateListing(product, true);
    else setUnlistTarget(product);
  };

  const confirmUnlist = async () => {
    if (!unlistTarget) return;
    await updateListing(unlistTarget, false);
    setUnlistTarget(null);
  };

  const addButton = (
    <Button asChild>
      <Link to="/admin/product/add">
        <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
        Add product
      </Link>
    </Button>
  );

  const renderContent = () => {
    if (status === "error") {
      return (
        <ErrorState
          className="m-4 border-0"
          title="Couldn't load products"
          onRetry={retry}
        />
      );
    }

    if (status === "ready" && products.length === 0) {
      return totalProducts > 0 ? (
        <EmptyState
          className="m-4 border-0"
          icon={ShoppingBag}
          title="This page is empty"
          description="There are no products on this page."
          action={
            <Button variant="outline" onClick={() => setPage(1)}>
              Go to the first page
            </Button>
          }
        />
      ) : (
        <EmptyState
          className="m-4 border-0"
          icon={ShoppingBag}
          title="No products yet"
          description="Add your first product to start selling."
          action={addButton}
        />
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="min-w-[16rem]">Product</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Stock</TableHead>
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
            <TableSkeletonRows rows={PAGE_SIZE} columns={COLUMNS} />
          ) : (
            products.map((product) => {
              const hasDiscount =
                product.offerPrice > 0 && product.offerPrice < product.price;
              return (
                <TableRow key={product.id}>
                  <TableCell className="py-3">
                    <div className="flex items-center gap-3">
                      <ImageWithFallback
                        src={product.image}
                        alt={product.name}
                        width={40}
                        className="h-14 w-10 shrink-0 rounded-md border"
                      />
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-medium" title={product.name}>
                          {product.name}
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {product.swatch && (
                            <span
                              className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border"
                              style={{ background: product.swatch }}
                              title={product.color}
                              aria-hidden="true"
                            />
                          )}
                          <span className="line-clamp-1">
                            {[product.category || "Uncategorized", product.fabric]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">
                    <p className="font-medium">
                      {formatCurrency(hasDiscount ? product.offerPrice : product.price)}
                    </p>
                    {hasDiscount && (
                      <p className="text-xs text-muted-foreground line-through">
                        <span className="sr-only">Regular price </span>
                        {formatCurrency(product.price)}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <div className="flex flex-col items-end gap-1">
                      <span>{formatNumber(product.totalStock)}</span>
                      {product.totalStock === 0 ? (
                        <StatusBadge label="Out of stock" tone="danger" />
                      ) : product.totalStock <= LOW_STOCK ? (
                        <StatusBadge label="Low stock" tone="warning" />
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={product.isListed}
                        onCheckedChange={(next) => handleSwitch(product, next)}
                        disabled={pendingIds.has(product.id)}
                        aria-label={
                          product.isListed
                            ? `Unlist ${product.name}`
                            : `List ${product.name}`
                        }
                      />
                      <StatusBadge status={product.isListed ? "listed" : "unlisted"} />
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <IconButton
                      label="Edit product"
                      onClick={() => navigate(`/admin/product/edit/${product.id}`)}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage what's for sale, prices, stock and visibility."
        breadcrumbs={[{ label: "Products" }]}
        actions={addButton}
      />

      <Card>
        <CardContent className="p-0">{renderContent()}</CardContent>
        {status !== "error" &&
          totalProducts > 0 &&
          !(status === "ready" && products.length === 0) && (
          <CardFooter className="border-t p-4">
            <AdminPagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              totalItems={totalProducts}
              pageSize={PAGE_SIZE}
              itemLabel="products"
              className="w-full"
            />
          </CardFooter>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(unlistTarget)}
        onOpenChange={(open) => !open && setUnlistTarget(null)}
        title={unlistTarget ? `Unlist "${unlistTarget.name}"?` : "Unlist product?"}
        description="It will be hidden from the store until you list it again."
        confirmLabel="Unlist"
        loading={Boolean(unlistTarget && pendingIds.has(unlistTarget.id))}
        onConfirm={confirmUnlist}
      />
    </div>
  );
}
