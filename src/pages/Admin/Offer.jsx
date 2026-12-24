/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import { CirclePercent, Plus, Trash2 } from "lucide-react";
import { notify } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AddOfferDialog from "@/ReuseComponets/Admin/AddOfferDialog";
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
import { formatNumber } from "@/utils/format";
import { formatStoreDate, storeToday, toStoreDateInput } from "@/utils/storeDate";

const PAGE_SIZE = 10;
const COLUMN_COUNT = 6;

const TABS = {
  product: {
    label: "Product offers",
    target: "Product",
    empty: "No product offers yet",
    emptyDescription: "Give a single product a limited-time discount.",
  },
  category: {
    label: "Category offers",
    target: "Category",
    empty: "No category offers yet",
    emptyDescription: "Discount a whole category, such as for a seasonal sale.",
  },
};

// An offer runs until the end of its last day in India.
const isExpired = (offer) => toStoreDateInput(offer.end_date) < storeToday();

function OfferTableHead({ targetLabel }) {
  return (
    <TableHeader>
      <TableRow>
        <TableHead className="pl-4">Name</TableHead>
        <TableHead>{targetLabel}</TableHead>
        <TableHead className="text-right">Discount</TableHead>
        <TableHead>Ends</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="pr-4 text-right">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
}

export default function Offer() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("product");
  const [offers, setOffers] = useState({ product: [], category: [] });
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [page, setPage] = usePageParam();
  // The offer stays set while the dialog closes, so its name doesn't blank out.
  const [offerToDelete, setOfferToDelete] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // `silent` refreshes after a change without swapping the table for skeletons.
  const fetchOffers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setStatus("loading");
    try {
      const response = await axiosInstance.get("/admin/offers");
      setOffers({
        product: response.data.productOffers ?? [],
        category: response.data.categoryOffers ?? [],
      });
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching offers:", error);
      if (silent) {
        notify.error(error.response?.data?.message || "Couldn't refresh the offers.");
      } else {
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const handleTabChange = (value) => {
    setActiveTab(value);
    if (page !== 1) setPage(1);
  };

  const openDelete = (offer) => {
    setOfferToDelete(offer);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!offerToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await axiosInstance.delete("/admin/offer", {
        data: { offerId: offerToDelete._id },
      });
      notify.success(`Offer ${offerToDelete.name} deleted`);
      setIsDeleteOpen(false);
      fetchOffers({ silent: true });
    } catch (error) {
      console.error("Error deleting offer:", error);
      notify.error(error.response?.data?.message || "Couldn't delete the offer. Try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const addButton = (
    <Button onClick={() => setIsAddOpen(true)}>
      <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
      Add offer
    </Button>
  );

  const renderTabContent = (key) => {
    const tab = TABS[key];
    const list = offers[key];

    if (status === "loading") {
      return (
        <Table>
          <OfferTableHead targetLabel={tab.target} />
          <TableBody>
            <TableSkeletonRows rows={4} columns={COLUMN_COUNT} />
          </TableBody>
        </Table>
      );
    }

    if (status === "error") {
      return (
        <ErrorState
          className="rounded-none border-0"
          title="Couldn't load offers"
          onRetry={() => fetchOffers()}
        />
      );
    }

    if (list.length === 0) {
      return (
        <EmptyState
          className="rounded-none border-0"
          icon={CirclePercent}
          title={tab.empty}
          description={tab.emptyDescription}
          action={
            <Button onClick={() => setIsAddOpen(true)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Add {key} offer
            </Button>
          }
        />
      );
    }

    const { pageItems } = paginate(list, page, PAGE_SIZE);
    return (
      <div className="animate-in fade-in-0 duration-300 motion-reduce:animate-none">
        <Table>
          <OfferTableHead targetLabel={tab.target} />
          <TableBody>
            {pageItems.map((offer) => (
              <TableRow key={offer._id}>
                <TableCell className="pl-4 font-medium">{offer.name}</TableCell>
                <TableCell className="max-w-[16rem] truncate" title={offer.target_name}>
                  {offer.target_name}
                </TableCell>
                <TableCell className="text-right tabular-nums">{offer.offer_value}%</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {formatStoreDate(offer.end_date)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={isExpired(offer) ? "expired" : "active"} />
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex justify-end">
                    <IconButton
                      label={`Delete offer ${offer.name}`}
                      tone="danger"
                      onClick={() => openDelete(offer)}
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

  const countLabel = (key) =>
    status === "ready" ? ` (${formatNumber(offers[key].length)})` : "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Offers"
        description="Limited-time percentage discounts on a single product or a whole category."
        actions={addButton}
      />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList>
          {Object.keys(TABS).map((key) => (
            <TabsTrigger key={key} value={key} className="tabular-nums">
              {TABS[key].label}
              {countLabel(key)}
            </TabsTrigger>
          ))}
        </TabsList>

        {Object.keys(TABS).map((key) => {
          const list = offers[key];
          const { totalPages, page: currentPage } = paginate(list, page, PAGE_SIZE);
          return (
            <TabsContent key={key} value={key} className="mt-0">
              <Card>
                <CardContent className="p-0">{renderTabContent(key)}</CardContent>
                {status === "ready" && list.length > 0 && (
                  <CardFooter className="border-t p-4">
                    <AdminPagination
                      className="w-full"
                      page={currentPage}
                      totalPages={totalPages}
                      onPageChange={setPage}
                      totalItems={list.length}
                      pageSize={PAGE_SIZE}
                      itemLabel="offers"
                    />
                  </CardFooter>
                )}
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>

      <AddOfferDialog
        isOpen={isAddOpen}
        setIsOpen={setIsAddOpen}
        activeTab={activeTab}
        onOfferAdded={() => fetchOffers({ silent: true })}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={`Delete offer ${offerToDelete?.name ?? ""}?`}
        description={
          offerToDelete
            ? `Customers will no longer get this discount on ${offerToDelete.target_name}. This can't be undone.`
            : undefined
        }
        confirmLabel={isDeleting ? "Deleting…" : "Delete offer"}
        destructive
        loading={isDeleting}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
