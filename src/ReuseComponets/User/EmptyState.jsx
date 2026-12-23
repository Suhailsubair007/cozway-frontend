/* eslint-disable react/prop-types */

// A centred message for an empty or failed page: an icon, a title, a line of
// help and the buttons that get the customer going again.
export default function EmptyState({ icon: Icon, title, children, actions }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center sm:py-24">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100">
        <Icon className="h-6 w-6 text-foreground/70" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">{children}</p>
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
