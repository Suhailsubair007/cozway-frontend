/* eslint-disable react/prop-types */
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { sizedImageUrl } from "@/ReuseComponets/Admin/common/imageUrl";
import { cn } from "@/lib/utils";

// Up to two letters: "Suhail Subair" -> "SS", "Suhail" -> "S".
const initialsOf = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();

// The customer's photo in a circle, or their initials when there is no photo
// (or it fails to load). `size` is the diameter in pixels.
export default function UserAvatar({ name, src, size = 40, alt = "", className }) {
  return (
    <Avatar className={cn("bg-neutral-100", className)} style={{ width: size, height: size }}>
      {src && (
        <AvatarImage src={sizedImageUrl(src, size)} alt={alt} className="object-cover" />
      )}
      {/* With a photo, wait briefly so a fast-loading image doesn't flash the letters first. */}
      <AvatarFallback
        delayMs={src ? 600 : 0}
        className="bg-neutral-900 font-semibold text-white"
        style={{ fontSize: Math.round(size * 0.36) }}
      >
        {initialsOf(name) || "U"}
      </AvatarFallback>
    </Avatar>
  );
}
