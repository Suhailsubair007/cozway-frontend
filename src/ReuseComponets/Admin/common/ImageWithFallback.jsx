/* eslint-disable react/prop-types */
import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { sizedImageUrl } from "./imageUrl";

// Every remote image in the admin goes through this: a shimmer while it
// loads, a soft fade-in when it arrives, and a neutral tile with an icon when
// the URL is missing or broken (never the browser's broken-image icon).
// The wrapper takes the size/aspect classes; the image fills it.
//   <ImageWithFallback src={url} alt={name} width={40} className="h-14 w-10 rounded-md" />
// `width` is the displayed width in CSS pixels; Cloudinary sends a 2x copy.
export default function ImageWithFallback({
  src,
  alt = "",
  width,
  className,
  imgClassName,
  fallbackIcon: FallbackIcon = ImageOff,
  fallbackLabel,
}) {
  const url = sizedImageUrl(src, width);
  // Remember which URL finished, so a new src starts as "loading" again
  // without an effect (a cached image can fire onLoad before effects run).
  const [loadedUrl, setLoadedUrl] = useState(null);
  const [failedUrl, setFailedUrl] = useState(null);

  const status = !url || failedUrl === url ? "error" : loadedUrl === url ? "loaded" : "loading";

  return (
    <div
      className={cn("relative overflow-hidden bg-muted", className)}
      role={status === "error" ? "img" : undefined}
      aria-label={status === "error" ? alt || fallbackLabel || "No image" : undefined}
    >
      {status === "loading" && (
        <div className="absolute inset-0 animate-pulse bg-muted" aria-hidden="true" />
      )}
      {status === "error" ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground">
          <FallbackIcon className="h-5 w-5 opacity-70" aria-hidden="true" />
          {fallbackLabel && <span className="px-1 text-center text-xs">{fallbackLabel}</span>}
        </div>
      ) : (
        <img
          key={url}
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedUrl(url)}
          onError={() => setFailedUrl(url)}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-300 motion-reduce:transition-none",
            status === "loaded" ? "opacity-100" : "opacity-0",
            imgClassName
          )}
        />
      )}
    </div>
  );
}
