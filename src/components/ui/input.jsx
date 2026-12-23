import * as React from "react"

import { cn } from "@/lib/utils"

// Scrolling the page with the pointer over a focused number field must not
// change its value (e.g. a price going from 500 to 499).
const blurNumberOnWheel = (event) => {
  if (event.currentTarget === document.activeElement) {
    event.currentTarget.blur();
  }
};

const Input = React.forwardRef(({ className, type, onWheel, ...props }, ref) => {
  return (
    (<input
      type={type}
      onWheel={type === "number" ? (event) => {
        blurNumberOnWheel(event);
        onWheel?.(event);
      } : onWheel}
      className={cn(
        // text-base below md stops iOS Safari from zooming into the field.
        "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props} />)
  );
})
Input.displayName = "Input"

export { Input }
