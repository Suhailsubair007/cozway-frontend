/* eslint-disable react/prop-types */
import { forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// Icon-only button with an accessible name and a hover/focus tooltip. Use for
// row actions (edit, delete, view). `label` is required: it is both the
// tooltip text and the aria-label. Needs the TooltipProvider in AdminLayout.
const IconButton = forwardRef(function IconButton(
  { label, children, className, variant = "ghost", tone, ...props },
  ref
) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          variant={variant}
          size="icon"
          aria-label={label}
          className={cn(
            "h-9 w-9",
            tone === "danger" && "text-destructive hover:bg-destructive/10 hover:text-destructive",
            className
          )}
          {...props}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
});

export default IconButton;
