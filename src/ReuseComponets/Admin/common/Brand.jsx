/* eslint-disable react/prop-types */
// The admin panel uses the shared Cozway wordmark (ReuseComponets/common/Brand),
// with "Admin panel" under it by default.
import { BrandWordmark as SharedWordmark } from "@/ReuseComponets/common/Brand";

export function BrandWordmark({ tagline = "Admin panel", ...props }) {
  return <SharedWordmark tagline={tagline} {...props} />;
}
