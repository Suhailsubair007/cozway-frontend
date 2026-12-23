/* eslint-disable react/prop-types */
import { useId } from "react";

// The frame of every My account tab: a title row (with an optional action on
// the right) over the tab's content, so switching tabs never shifts the page.
export default function AccountSection({ title, description, action, children }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId}>
      <div className="flex min-h-[3.25rem] flex-wrap items-end justify-between gap-3 border-b pb-4">
        <div className="min-w-0">
          <h2 id={headingId} className="text-lg font-semibold text-foreground">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className="pt-6">{children}</div>
    </section>
  );
}

// Shown while a tab's code loads (ProfilePage) and as a generic fallback.
export function AccountSectionSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="border-b pb-4">
        <div className="h-5 w-40 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-4 w-64 max-w-full animate-pulse rounded bg-muted" />
      </div>
      <div className="space-y-4 pt-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}
