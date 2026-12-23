/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Inbox, RefreshCw, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

// Placeholder for a list, table or chart with nothing to show. Pass an
// `action` (usually the page's "Add …" button) so the admin knows what to do.
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed bg-background px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <Icon className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

// Shown when the data for a page or section couldn't be loaded. Never show an
// empty list for a failed request: the admin would think there is no data.
export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this data. Check your connection and try again.",
  onRetry,
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-destructive/30 bg-destructive/5 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}

// For a detail or edit page whose record doesn't exist (bad or deleted ID).
export function NotFoundState({
  title = "Not found",
  description = "This record doesn't exist or has been removed.",
  backTo,
  backLabel = "Go back",
  className,
}) {
  return (
    <EmptyState
      icon={SearchX}
      title={title}
      description={description}
      className={className}
      action={
        backTo && (
          <Button asChild variant="outline">
            <Link to={backTo}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              {backLabel}
            </Link>
          </Button>
        )
      }
    />
  );
}

// Skeleton rows to put inside a <TableBody> while a table loads, so the page
// keeps its layout instead of flashing a spinner.
export function TableSkeletonRows({ rows = 5, columns = 4 }) {
  return Array.from({ length: rows }, (_, row) => (
    <TableRow key={row} aria-hidden="true" className="hover:bg-transparent">
      {Array.from({ length: columns }, (_, column) => (
        <TableCell key={column}>
          <Skeleton className={cn("h-4", column === 0 ? "w-3/4" : "w-1/2")} />
        </TableCell>
      ))}
    </TableRow>
  ));
}

// Skeleton for a form card while its record loads (edit pages).
export function FormSkeleton({ fields = 4 }) {
  return (
    <Card aria-busy="true" aria-label="Loading">
      <CardContent className="space-y-6 p-6">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
        <div className="flex justify-end gap-2">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-32" />
        </div>
      </CardContent>
    </Card>
  );
}

// Shown in the content area while a page's code loads (lazy routes). The
// sidebar and top bar stay in place.
export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="space-y-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-64" />
      </div>
      <Card>
        <CardContent className="space-y-4 p-6">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
