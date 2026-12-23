/* eslint-disable react/prop-types */
import { cn } from "@/lib/utils";

// The Cozway brand, shared by the storefront and the admin panel: the
// "cozway.com" wordmark set as text in the display typeface (Outfit), so it
// stays sharp at any size and needs no image download.

// "cozway.com", with an optional line under it (e.g. "Admin panel").
export function BrandWordmark({ tagline = null, className, inverted = false }) {
  return (
    <span className={cn("grid min-w-0 leading-tight", className)}>
      <span
        className={cn(
          "truncate font-display text-[22px] font-bold tracking-[-0.03em]",
          inverted ? "text-white" : "text-foreground"
        )}
      >
        cozway
        <span className={cn("font-medium", inverted ? "text-white/60" : "text-muted-foreground")}>
          .com
        </span>
      </span>
      {tagline && (
        <span
          className={cn(
            "truncate text-xs font-normal",
            inverted ? "text-white/60" : "text-muted-foreground"
          )}
        >
          {tagline}
        </span>
      )}
    </span>
  );
}

// The logo used in headers and footers.
export function BrandLogo({ className, inverted = false, tagline = null }) {
  return <BrandWordmark className={className} inverted={inverted} tagline={tagline} />;
}
