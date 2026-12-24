/* eslint-disable react/prop-types */
import { useEffect, useSyncExternalStore } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getNotifications, notify, subscribeToNotifications } from "@/lib/notify";

const TONES = {
  success: "bg-success/10 text-success",
  error: "bg-destructive/10 text-destructive",
  warning: "bg-warning/10 text-warning",
  info: "bg-neutral-100 text-foreground",
};

const SCREEN_READER_LABELS = {
  success: "Success",
  error: "Error",
  warning: "Warning",
  info: "Information",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const button = cn(
  "inline-flex h-11 w-full items-center justify-center rounded-full px-4 text-sm font-medium transition-colors",
  focusRing
);
const primaryButton = cn(button, "bg-foreground text-background hover:bg-foreground/90");
const secondaryButton = cn(button, "border border-input bg-background text-foreground hover:bg-neutral-50");

// A soft coloured circle that pops in, then a tick, a cross or a "!" that
// draws itself.
function StatusIcon({ type }) {
  const reduce = useReducedMotion();
  const draw = (delay) => ({
    initial: reduce ? false : { pathLength: 0, opacity: 0 },
    animate: { pathLength: 1, opacity: 1 },
    transition: { duration: 0.3, delay, ease: "easeOut" },
  });

  return (
    <motion.div
      initial={reduce ? false : { scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 320, damping: 20 }}
      className={cn("mx-auto flex h-14 w-14 items-center justify-center rounded-full", TONES[type])}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-7 w-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {type === "success" && <motion.path d="M5 12.5l4.5 4.5L19 7.5" {...draw(0.15)} />}
        {type === "error" && (
          <>
            <motion.path d="M7 7l10 10" {...draw(0.15)} />
            <motion.path d="M17 7L7 17" {...draw(0.3)} />
          </>
        )}
        {type === "warning" && (
          <>
            <motion.path d="M12 6.5v7" {...draw(0.15)} />
            <motion.path d="M12 17.5v.01" {...draw(0.35)} />
          </>
        )}
        {type === "info" && (
          <>
            <motion.path d="M12 11v6" {...draw(0.15)} />
            <motion.path d="M12 7.5v.01" {...draw(0.35)} />
          </>
        )}
      </svg>
    </motion.div>
  );
}

// The product a message is about, e.g. the shirt just added to the cart.
function ItemRow({ item }) {
  return (
    <div className="mt-5 flex items-center gap-3 rounded-xl border p-3 text-left">
      <div className="aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-md bg-muted">
        {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="line-clamp-2 text-sm font-medium text-foreground">{item.name}</p>
        {item.meta && <p className="mt-0.5 text-xs text-muted-foreground">{item.meta}</p>}
      </div>
    </div>
  );
}

// Shows the messages from notify(), one at a time, as a small centred modal.
// Mounted once for the whole app (App.jsx).
export default function FeedbackHost() {
  const queue = useSyncExternalStore(subscribeToNotifications, getNotifications);
  const current = queue[0];
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!current?.duration) return undefined;
    const timer = setTimeout(() => notify.dismiss(current.id), current.duration);
    return () => clearTimeout(timer);
  }, [current]);

  const close = () => current && notify.dismiss(current.id);
  const isProblem = current?.type === "error" || current?.type === "warning";

  return (
    <DialogPrimitive.Root open={Boolean(current)} onOpenChange={(open) => !open && close()}>
      <DialogPrimitive.Portal>
        {/* The overlay centres the card with a grid, not a 50% transform, so
            the text always lands on whole pixels and stays sharp. */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/50 p-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
          {current && (
            <DialogPrimitive.Content
              key={current.id}
              asChild
              role={isProblem ? "alertdialog" : "dialog"}
            >
              <motion.div
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="relative w-full max-w-sm rounded-2xl bg-background p-6 text-center shadow-2xl"
              >
                <DialogPrimitive.Close
                  aria-label="Close"
                  className={cn(
                    "absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-neutral-100 hover:text-foreground",
                    focusRing
                  )}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>

                <div className="pt-2">
                  <StatusIcon type={current.type} />
                </div>
                <DialogPrimitive.Title className="mt-4 text-lg font-semibold leading-snug text-foreground">
                  {current.title}
                </DialogPrimitive.Title>
                {current.description ? (
                  <DialogPrimitive.Description className="mx-auto mt-1.5 max-w-[18rem] text-sm leading-relaxed text-muted-foreground">
                    {current.description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">
                    {SCREEN_READER_LABELS[current.type]}
                  </DialogPrimitive.Description>
                )}

                {current.item && <ItemRow item={current.item} />}

                <div className="mt-6 space-y-2">
                  {current.action ? (
                    <>
                      <button
                        type="button"
                        className={primaryButton}
                        onClick={(event) => {
                          close();
                          current.action.onClick?.(event);
                        }}
                      >
                        {current.action.label}
                      </button>
                      <button type="button" className={secondaryButton} onClick={close}>
                        {current.dismissLabel ?? "Close"}
                      </button>
                    </>
                  ) : (
                    <button type="button" className={primaryButton} onClick={close}>
                      {current.dismissLabel ?? "OK"}
                    </button>
                  )}
                </div>
              </motion.div>
            </DialogPrimitive.Content>
          )}
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
