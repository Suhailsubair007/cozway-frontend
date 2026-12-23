/* eslint-disable react/prop-types */
import { Fragment, useContext } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";
import useAdminTitle from "./useAdminTitle";
import { BreadcrumbSlotContext } from "./layoutContext";

// Breadcrumb trail that always starts at Dashboard. `items` are the levels
// after Dashboard: [{ label, to }]. The last item is the current page and is
// never a link. Links use the router, so the app doesn't reload. On small
// screens only the current page is shown, so the top bar never overflows.
export function AdminBreadcrumb({ items = [] }) {
  const trail = [{ label: "Dashboard", to: "/admin/dashboard" }, ...items];

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-sm">
        {trail.map((item, index) => {
          const isLast = index === trail.length - 1;
          const label = <span className="block max-w-[14rem] truncate">{item.label}</span>;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <BreadcrumbItem className={cn("min-w-0", !isLast && "hidden md:inline-flex")}>
                {isLast || !item.to ? (
                  <BreadcrumbPage className="min-w-0 font-medium">{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={item.to}>{label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator className="hidden md:block" />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

// Standard header for every admin page: one H1, optional description, and the
// page's primary actions on the right (they wrap below the title on small
// screens). The breadcrumb renders in the layout's top bar. Also sets the tab
// title. Pass breadcrumbs={null} to show none.
export default function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  documentTitle,
}) {
  useAdminTitle(documentTitle ?? title);
  const breadcrumbSlot = useContext(BreadcrumbSlotContext);

  const breadcrumb =
    breadcrumbs === null ? null : <AdminBreadcrumb items={breadcrumbs ?? [{ label: title }]} />;

  return (
    <>
      {breadcrumb && breadcrumbSlot && createPortal(breadcrumb, breadcrumbSlot)}
      <div className="space-y-3">
        {breadcrumb && !breadcrumbSlot && breadcrumb}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>
          )}
        </div>
      </div>
    </>
  );
}
