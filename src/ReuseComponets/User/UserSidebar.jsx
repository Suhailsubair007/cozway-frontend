import { useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { notify } from "@/lib/notify";
import { Gift, KeyRound, LogOut, MapPin, Package, Ticket, User, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import axiosInstance from "@/config/axiosConfig";
import { logoutUser } from "@/redux/UserSlice";
import UserAvatar from "./UserAvatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const MENU_ITEMS = [
  { icon: User, label: "My profile", path: "/profile", end: true },
  { icon: MapPin, label: "Addresses", path: "/profile/delivery-address" },
  { icon: Package, label: "My orders", path: "/profile/orders" },
  { icon: Wallet, label: "Wallet", path: "/profile/wallet" },
  { icon: Ticket, label: "Coupons", path: "/profile/coupons" },
  { icon: KeyRound, label: "Change password", path: "/profile/change-password" },
  { icon: Gift, label: "Refer a friend", path: "/profile/referal" },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

// My account navigation: a column on wide screens (ProfilePage puts it beside
// the tab), a row of tabs that scrolls sideways on phones.
export default function UserProfileSidebar() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const userInfo = useSelector((state) => state.user.userInfo);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const tabsRef = useRef(null);

  // On phones, bring the current tab into view in the sideways row. Sets
  // scrollLeft directly: scrollIntoView could also scroll the page.
  useLayoutEffect(() => {
    const row = tabsRef.current;
    const active = row?.querySelector('[aria-current="page"]');
    if (!row || !active) return;
    row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [pathname]);

  const handleLogout = async () => {
    try {
      const response = await axiosInstance.post("/users/logout");
      if (response.status === 200) {
        dispatch(logoutUser());
        navigate("/");
        notify.success("You're logged out.");
      } else {
        notify.error("Failed to log out. Please try again.");
      }
    } catch (err) {
      console.error("Logout error:", err);
      notify.error("Something went wrong while logging out.");
    }
  };

  return (
    <>
      {/* Wide screens */}
      <nav aria-label="My account" className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
        {userInfo?.name && (
          <div className="mb-3 flex items-center gap-3 border-b px-1 pb-4">
            <UserAvatar name={userInfo.name} src={userInfo.profileImage} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{userInfo.name}</p>
              {userInfo.email && (
                <p className="truncate text-xs text-muted-foreground">{userInfo.email}</p>
              )}
            </div>
          </div>
        )}
        <ul className="space-y-0.5">
          {MENU_ITEMS.map(({ icon: Icon, label, path, end }) => (
            <li key={path}>
              <NavLink
                to={path}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                    isActive
                      ? "bg-neutral-100 font-medium text-foreground"
                      : "text-muted-foreground hover:bg-neutral-50 hover:text-foreground",
                    focusRing
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t pt-3">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className={cn(
              "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-neutral-50 hover:text-foreground",
              focusRing
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Log out
          </button>
        </div>
      </nav>

      {/* Phones and tablets */}
      <nav aria-label="My account" className="-mx-4 sm:-mx-6 lg:hidden">
        {/* The bottom line is an inset shadow: the row scrolls sideways, which
            would clip a border pulled under the tabs with a negative margin. */}
        <ul
          ref={tabsRef}
          className="flex overflow-x-auto px-4 shadow-[inset_0_-1px_0_hsl(var(--border))] sm:px-6"
        >
          {MENU_ITEMS.map(({ label, path, end }) => (
            <li key={path} className="shrink-0">
              <NavLink
                to={path}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "inline-flex h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm transition-colors",
                    isActive
                      ? "border-foreground font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                    focusRing
                  )
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
          <li className="shrink-0">
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className={cn(
                "inline-flex h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-sm text-muted-foreground transition-colors hover:text-foreground",
                focusRing
              )}
            >
              Log out
            </button>
          </li>
        </ul>
      </nav>

      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Log out of Cozway?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;ll need to log in again to see your cart, wishlist and orders.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout}>Log out</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
