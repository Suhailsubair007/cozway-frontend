import { createContext } from "react";

// DOM node in the admin top bar where the current page's breadcrumb renders.
// AdminLayout provides it; PageHeader portals its breadcrumb into it.
export const BreadcrumbSlotContext = createContext(null);
