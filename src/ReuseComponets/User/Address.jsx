/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { AlertCircle, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import AccountSection from "./AccountSection";
import AddAddressModal from "./AddNewAddress";
import EditAddressModal from "./EditAddressModal";
import EmptyState from "./EmptyState";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function AddressCard({ address, busy, onEdit, onDelete }) {
  const place = [address.city, address.district, address.state].filter(Boolean).join(", ");
  const textButton = cn(
    "inline-flex items-center gap-1.5 rounded text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
    focusRing
  );
  return (
    <li className={cn("flex flex-col rounded-xl border p-4 transition-opacity", busy && "opacity-60")}>
      <p className="font-medium text-foreground">{address.name}</p>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {address.address}
        {address.landmark && `, near ${address.landmark}`}
        <br />
        {place}
        {address.pincode && ` – ${address.pincode}`}
      </p>
      <p className="mt-2 text-sm text-foreground">
        {address.phone}
        {address.alternatePhone && `, ${address.alternatePhone}`}
      </p>
      <div className="mt-auto flex gap-5 pt-4">
        <button type="button" onClick={() => onEdit(address)} disabled={busy} className={textButton}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Edit
        </button>
        <button type="button" onClick={() => onDelete(address)} disabled={busy} className={textButton}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </button>
      </div>
    </li>
  );
}

function AddressSkeleton() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
      {[0, 1].map((i) => (
        <li key={i} className="rounded-xl border p-4">
          <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-3.5 w-5/6 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-3.5 w-1/3 animate-pulse rounded bg-muted" />
          <div className="mt-5 h-4 w-28 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}

export default function Address() {
  const user = useSelector((state) => state.user.userInfo.id);
  const [addresses, setAddresses] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  // Kept after the edit dialog closes, so it doesn't empty out while fading.
  const [editingAddress, setEditingAddress] = useState(null);
  // The address being deleted stays set after the dialog closes, so its
  // text doesn't change while it fades out.
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // No saved addresses comes back as a 404: that's an empty list.
  const loadAddresses = useCallback(async () => {
    setStatus("loading");
    try {
      const response = await axiosInstance.get(`/users/addresses/${user}`);
      setAddresses(response.data.addresses ?? []);
      setStatus("ready");
    } catch (error) {
      if (error.response?.status === 404) {
        setAddresses([]);
        setStatus("ready");
      } else {
        console.error("Error fetching addresses:", error);
        setStatus("error");
      }
    }
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const openEdit = (address) => {
    setEditingAddress(address);
    setIsEditOpen(true);
  };

  const askDelete = (address) => {
    setAddressToDelete(address);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    const address = addressToDelete;
    setDeleteOpen(false);
    if (!address) return;
    setDeletingId(address._id);
    try {
      await axiosInstance.delete(`/users/address/${address._id}`);
      setAddresses((current) => current.filter((item) => item._id !== address._id));
      notify.success("Address deleted");
    } catch (error) {
      console.error("Error deleting address:", error);
      notify.error(error.response?.data?.message ?? "Couldn't delete the address. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdated = (updated) =>
    setAddresses((current) => current.map((item) => (item._id === updated._id ? updated : item)));

  // The add dialog may hand back only some fields; reload so the new card
  // shows the full address.
  const handleAdded = (added) => {
    if (added?._id && added.city && added.state) {
      setAddresses((current) => [...current, added]);
    } else {
      loadAddresses();
    }
  };

  let content;
  if (status === "loading") {
    content = <AddressSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your addresses"
        actions={
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={loadAddresses}>
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else if (addresses.length === 0) {
    content = (
      <EmptyState
        icon={MapPin}
        title="No saved addresses"
        actions={
          <Button className="h-10 rounded-full px-5" onClick={() => setIsAddOpen(true)}>
            Add an address
          </Button>
        }
      >
        Save an address to check out faster.
      </EmptyState>
    );
  } else {
    content = (
      <ul className="grid gap-4 sm:grid-cols-2">
        {addresses.map((address) => (
          <AddressCard
            key={address._id}
            address={address}
            busy={deletingId === address._id}
            onEdit={openEdit}
            onDelete={askDelete}
          />
        ))}
      </ul>
    );
  }

  return (
    <AccountSection
      title="Addresses"
      description="Where we deliver your orders."
      action={
        status === "ready" &&
        addresses.length > 0 && (
          <Button variant="outline" className="h-9 rounded-full px-4" onClick={() => setIsAddOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add address
          </Button>
        )
      }
    >
      {content}

      <AddAddressModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} onAdd={handleAdded} />
      <EditAddressModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        address={editingAddress}
        onUpdate={handleUpdated}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this address?</AlertDialogTitle>
            <AlertDialogDescription>
              {addressToDelete
                ? `${addressToDelete.name}, ${addressToDelete.address} will be removed from your saved addresses.`
                : "It will be removed from your saved addresses."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AccountSection>
  );
}
