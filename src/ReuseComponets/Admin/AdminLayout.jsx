/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notify";
import { useDispatch, useSelector } from "react-redux";
import {
  ChevronsUpDown,
  CirclePercent,
  CreditCard,
  ExternalLink,
  FileText,
  ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  ShoppingBag,
  ShoppingCart,
  Ticket,
  Users,
} from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { logoutAdmin } from "@/redux/AdminSlice";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import ConfirmDialog from "@/ReuseComponets/Admin/common/ConfirmDialog";
import { BrandWordmark } from "@/ReuseComponets/Admin/common/Brand";
import { BreadcrumbSlotContext } from "@/ReuseComponets/Admin/common/layoutContext";

// Grouped like a standard store admin. Labels are plural nouns matching each
// page's title. Nested routes (e.g. /admin/orders/:id) keep their parent active.
const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { to: "/admin/report", icon: FileText, label: "Sales report" },
    ],
  },
  {
    label: "Sales",
    items: [
      { to: "/admin/orders", icon: ShoppingCart, label: "Orders" },
      { to: "/admin/payments", icon: CreditCard, label: "Payments" },
      { to: "/admin/customers", icon: Users, label: "Customers" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { to: "/admin/product", icon: ShoppingBag, label: "Products" },
      { to: "/admin/categories", icon: Layers, label: "Categories" },
      { to: "/admin/banner", icon: ImageIcon, label: "Banners" },
    ],
  },
  {
    label: "Marketing",
    items: [
      { to: "/admin/coupons", icon: Ticket, label: "Coupons" },
      { to: "/admin/offer", icon: CirclePercent, label: "Offers" },
    ],
  },
];

const isActivePath = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

const initialsOf = (admin) => {
  const source = admin?.name || admin?.email || "Admin";
  return source
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
};

// The sidebar remembers expanded/collapsed in a cookie (set by SidebarProvider).
const readSidebarOpen = () =>
  !document.cookie.split("; ").some((cookie) => cookie === "sidebar:state=false");

// Collapse/expand button for the top bar. Desktop: shrinks the sidebar to an
// icon rail (animated). Mobile: opens the sidebar as a sheet.
function SidebarToggle() {
  const { toggleSidebar, state, isMobile } = useSidebar();
  const label = isMobile ? "Open menu" : state === "expanded" ? "Collapse sidebar" : "Expand sidebar";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="-ml-1 h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={toggleSidebar}
          aria-label={label}
        >
          <PanelLeft className="h-4 w-4" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {label}
        {!isMobile && <span className="ml-2 text-xs text-muted-foreground">⌘B</span>}
      </TooltipContent>
    </Tooltip>
  );
}

function AccountMenu({ admin, onLogoutClick }) {
  const { isMobile } = useSidebar();
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {/* modal={false}: opening the logout dialog from a modal menu can leave
            the page unclickable (Radix pointer-events lock). */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              aria-label="Account menu"
            >
              <Avatar className="h-8 w-8 rounded-md">
                <AvatarFallback className="rounded-md bg-primary text-xs font-medium text-primary-foreground">
                  {initialsOf(admin)}
                </AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{admin?.name || "Admin"}</span>
                <span className="truncate text-xs text-muted-foreground">{admin?.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56"
            side={isMobile ? "top" : "right"}
            align="end"
            sideOffset={8}
          >
            <DropdownMenuLabel className="font-normal">
              <p className="truncate text-sm font-medium">{admin?.name || "Admin"}</p>
              {admin?.email && (
                <p className="truncate text-xs text-muted-foreground">{admin.email}</p>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer">
              <a href="/" target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                View store
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onLogoutClick}
              className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function AdminSidebar({ admin, onLogoutClick }) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  // Close the mobile sheet after navigating.
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border">
        <SidebarMenu>
          <SidebarMenuItem>
            {/* Brand: a link to the dashboard. Hidden while the sidebar is collapsed. */}
            <SidebarMenuButton
              asChild
              size="lg"
              tooltip="Go to dashboard"
              className="group-data-[collapsible=icon]:hidden"
            >
              <Link to="/admin/dashboard" aria-label="cozway.com admin, go to dashboard">
                <BrandWordmark />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map(({ to, icon: Icon, label }) => (
                  <SidebarMenuItem key={to}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActivePath(pathname, to)}
                      tooltip={label}
                      className="transition-colors duration-150"
                    >
                      <NavLink to={to}>
                        <Icon aria-hidden="true" />
                        <span>{label}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <AccountMenu admin={admin} onLogoutClick={onLogoutClick} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

// Frame for every page after login (shadcn Sidebar layout):
// - a sidebar that collapses to an icon rail with a smooth width animation
//   (top-bar button, clicking the sidebar edge, or Cmd/Ctrl+B), remembered
//   across visits, and shown as a sheet on phones;
// - a sticky top bar with the toggle and the current page's breadcrumb;
// - the page content, which fades in on each new page.
export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const admin = useSelector((state) => state.admin.adminInfo);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [breadcrumbSlot, setBreadcrumbSlot] = useState(null);
  const [defaultOpen] = useState(readSidebarOpen);

  // New page: start at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    // Wait for the server to clear its cookies before showing the login page,
    // so a quick re-login can't race with this request.
    let serverLoggedOut = true;
    try {
      await axiosInstance.post("/admin/auth/logout");
    } catch (err) {
      serverLoggedOut = false;
      console.error("Logout error:", err);
    }

    // Always end the session on this device, even if the request failed.
    setIsLoggingOut(false);
    setIsLogoutDialogOpen(false);
    dispatch(logoutAdmin());
    navigate("/admin", { replace: true });

    if (serverLoggedOut) {
      notify.success("Logged out successfully");
    } else {
      notify.warning("Logged out on this device, but the server could not be reached.");
    }
  };

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AdminSidebar admin={admin} onLogoutClick={() => setIsLogoutDialogOpen(true)} />

      <SidebarInset className="min-w-0 bg-muted/40">
        {/* Page tooltips wait a moment; the sidebar's own tooltips are instant. */}
        <TooltipProvider delayDuration={300}>
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-6">
            <SidebarToggle />
            <Separator orientation="vertical" className="mr-1 h-4" />
            <div ref={setBreadcrumbSlot} className="min-w-0 flex-1" />
          </header>

          <BreadcrumbSlotContext.Provider value={breadcrumbSlot}>
            <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
              <div key={pathname} className="admin-page-in">
                {children}
              </div>
            </div>
          </BreadcrumbSlotContext.Provider>
        </TooltipProvider>
      </SidebarInset>

      <ConfirmDialog
        open={isLogoutDialogOpen}
        onOpenChange={setIsLogoutDialogOpen}
        title="Log out of the admin panel?"
        description="You'll need to sign in again to manage the store."
        confirmLabel={isLoggingOut ? "Logging out…" : "Log out"}
        destructive
        loading={isLoggingOut}
        onConfirm={handleLogout}
      />
    </SidebarProvider>
  );
}
