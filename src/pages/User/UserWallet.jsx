/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { notify } from "@/lib/notify";
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import AccountSection from "@/ReuseComponets/User/AccountSection";
import EmptyState from "@/ReuseComponets/User/EmptyState";
import WalletPopup from "@/ReuseComponets/User/WalletPopup";
import { formatPrice } from "@/ReuseComponets/User/shop/productDisplay";
import { payWithRazorpay } from "@/ReuseComponets/User/Payment/razorpayCheckout";

// Balance and transactions, newest first (a top-up's response lists the new
// transaction last).
const toWallet = (wallet) => ({
  balance: Number(wallet?.balance) || 0,
  transactions: [...(wallet?.transactions ?? [])].sort(
    (a, b) => new Date(b.transaction_date) - new Date(a.transaction_date)
  ),
});

// Refunds and order payments carry the order they belong to; a credit
// without one is money added or a referral reward.
const describe = (credit, orderId) => {
  if (orderId) return credit ? "Refund" : "Order payment";
  return credit ? "Money added" : "Money used";
};

const formatDate = (value) =>
  new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function TransactionRow({ transaction }) {
  const credit = transaction.transaction_type === "credit";
  const status = (transaction.transaction_status ?? "").toLowerCase();
  const Icon = credit ? ArrowDownLeft : ArrowUpRight;
  return (
    <li className="flex items-center gap-3 py-3.5">
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
          credit ? "bg-success/10 text-success" : "bg-neutral-100 text-foreground/70"
        )}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">
          {describe(credit, transaction.order_id)}
          {transaction.order_id && (
            <Link
              to={`/profile/orders/${transaction.order_id}`}
              className="ml-2 rounded text-xs font-normal text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View order
            </Link>
          )}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDate(transaction.transaction_date)}
          {status && status !== "completed" && <span className="capitalize"> · {status}</span>}
        </p>
      </div>
      <p className={cn("shrink-0 text-sm font-semibold", credit ? "text-success" : "text-foreground")}>
        {credit ? "+" : "−"}
        {formatPrice(Number(transaction.amount) || 0)}
      </p>
    </li>
  );
}

function WalletSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="h-[7.5rem] animate-pulse rounded-2xl bg-muted" />
      <div className="mt-8 h-4 w-28 animate-pulse rounded bg-muted" />
      <ul className="mt-3 divide-y border-y">
        {[0, 1, 2, 3].map((i) => (
          <li key={i} className="flex items-center gap-3 py-3.5">
            <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
              <div className="h-3 w-40 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-4 w-16 animate-pulse rounded bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function UserWallet() {
  const userId = useSelector((state) => state.user.userInfo.id);
  const [wallet, setWallet] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const loadWallet = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await axiosInstance.get("/users/wallet", { params: { userId } });
      setWallet(toWallet(data.wallet));
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching wallet:", error);
      setStatus("error");
    }
  }, [userId]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  // Money is added only once the server has checked the payment with
  // Razorpay. The dialog closes first, as Razorpay opens its own window.
  const handleAddFunds = async (amount) => {
    let payment;
    try {
      const { data } = await axiosInstance.post("/users/payments/razorpay/wallet", { amount });
      payment = data.payment;
    } catch (error) {
      console.error("Error starting the top-up:", error);
      notify.error(error.response?.data?.message ?? "Couldn't start the payment. Please try again.");
      return;
    }
    setIsPopupOpen(false);

    try {
      const result = await payWithRazorpay(payment);
      if (result.status === "paid") {
        setWallet(toWallet(result.data.wallet));
        notify.success(`${formatPrice(amount)} added to your wallet`);
      } else if (result.status === "pending") {
        notify.info("We're confirming your payment with Razorpay. Your balance will update shortly.");
        setTimeout(loadWallet, 5000);
      } else if (result.status === "failed") {
        notify.error("The payment failed. No money was added.");
      }
    } catch (error) {
      console.error("Couldn't open Razorpay:", error);
      notify.error("Couldn't open the payment window. Please try again.");
    }
  };

  let content;
  if (status === "loading") {
    content = <WalletSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your wallet"
        actions={
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={loadWallet}>
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else {
    content = (
      <>
        <div className="flex h-[7.5rem] items-center justify-between gap-4 rounded-2xl bg-neutral-950 px-6 text-white">
          <div>
            <p className="text-sm text-white/70">Available balance</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{formatPrice(wallet.balance)}</p>
          </div>
          <Button
            onClick={() => setIsPopupOpen(true)}
            className="h-10 rounded-full bg-white px-4 text-neutral-900 hover:bg-white/90"
          >
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Add money
          </Button>
        </div>

        <h3 className="mt-8 text-sm font-semibold text-foreground">Transactions</h3>
        {wallet.transactions.length === 0 ? (
          <p className="mt-3 rounded-xl bg-neutral-50 px-4 py-8 text-center text-sm text-muted-foreground">
            No transactions yet. Money you add, refunds and referral rewards show up here.
          </p>
        ) : (
          <ul className="mt-3 divide-y border-y">
            {wallet.transactions.map((transaction, index) => (
              <TransactionRow key={transaction._id ?? index} transaction={transaction} />
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <AccountSection title="Wallet" description="Use your balance to pay at checkout.">
      {content}
      <WalletPopup
        isOpen={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
        onAddFunds={handleAddFunds}
      />
    </AccountSection>
  );
}
