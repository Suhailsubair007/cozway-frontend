// The checkout's layout while it loads, inside CheckoutPage's container and
// title: address and payment on the left, the order summary on the right.
export function CheckoutSkeleton() {
  return (
    <div
      className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10"
      aria-busy="true"
      aria-label="Loading checkout"
    >
      <div className="space-y-8 border-t pt-6" aria-hidden="true">
        <div>
          <div className="h-6 w-44 animate-pulse rounded bg-muted" />
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
          <div className="mt-3 h-[54px] animate-pulse rounded-xl bg-muted" />
        </div>
        <div className="border-t pt-8">
          <div className="h-6 w-40 animate-pulse rounded bg-muted" />
          <div className="mt-4 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[70px] animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-8 h-[28rem] animate-pulse rounded-2xl bg-muted lg:mt-0" aria-hidden="true" />
    </div>
  );
}
