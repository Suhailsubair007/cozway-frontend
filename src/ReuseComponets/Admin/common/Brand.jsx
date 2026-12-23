/* eslint-disable react/prop-types */
import { cn } from "@/lib/utils";

// Square brand mark: the "c" of cozway on the primary colour. Used alone when
// the sidebar is collapsed, and next to the wordmark elsewhere.
export function BrandMark({ className }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary font-display text-base font-semibold leading-none text-primary-foreground",
        className
      )}
      aria-hidden="true"
    >
      c
    </span>
  );
}

// "cozway.com" set in the display typeface, with an optional "Admin panel"
// line under it. Text, not an image, so it stays sharp and loads instantly.
export function BrandWordmark({ tagline = "Admin panel", className }) {
  return (
    <span className={cn("grid min-w-0 leading-tight", className)}>
      <span className="truncate font-display text-[17px] font-semibold tracking-tight text-foreground">
        cozway<span className="text-muted-foreground">.com</span>
      </span>
      {tagline && (
        <span className="truncate text-xs font-normal text-muted-foreground">{tagline}</span>
      )}
    </span>
  );
}
