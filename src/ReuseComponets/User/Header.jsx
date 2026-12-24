/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { notify } from "@/lib/notify";
import { Heart, LogOut, Menu, Package, ShoppingBag, User, Wallet } from "lucide-react";
import axiosInstance from "@/config/axiosConfig";
import { logoutUser, updateUserDetails } from "../../redux/UserSlice";
import { cn } from "@/lib/utils";
import { COUNTS_CHANGED } from "@/utils/storeEvents";
import { BrandLogo } from "@/ReuseComponets/common/Brand";
import HeaderSearch from "@/ReuseComponets/User/HeaderSearch";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/ReuseComponets/User/UserAvatar";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

// The logo is the way home on wide screens; the phone menu lists Home too.
const NAV_LINKS = [
  { to: "/shop", label: "Shop" },
  { to: "/story", label: "Our story" },
  { to: "/contact", label: "Contact" },
];
const MOBILE_NAV_LINKS = [{ to: "/", label: "Home", end: true }, ...NAV_LINKS];

const ACCOUNT_LINKS = [
  { to: "/profile", label: "My account", icon: User },
  { to: "/profile/orders", label: "My orders", icon: Package },
  { to: "/profile/wallet", label: "Wallet", icon: Wallet },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function CountBadge({ count }) {
  if (!count) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-neutral-900 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function IconLink({ to, label, count, className, children }) {
  return (
    <Link
      to={to}
      aria-label={count ? `${label} (${count})` : label}
      title={label}
      className={cn(
        "relative inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground",
        focusRing,
        className
      )}
    >
      {children}
      <CountBadge count={count} />
    </Link>
  );
}

export default function Header() {
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const user = useSelector((state) => state.user.userInfo);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Badge counts: fetched on load and again whenever a page changes the cart
  // or wishlist (notifyCountsChanged in utils/storeEvents). The header stays
  // mounted across pages (StoreLayout), so this runs once per login, and the
  // counts reset on logout so the next account never shows the last one's.
  useEffect(() => {
    if (!user?.id) {
      setCartCount(0);
      setWishlistCount(0);
      return undefined;
    }
    const refreshCounts = () => {
      axiosInstance
        .get(`/users/cartLength/${user.id}`)
        .then((response) => setCartCount(response.data.productCount ?? 0))
        .catch((error) => console.error("Error fetching cart:", error));
      axiosInstance
        .get(`/users/wishlist/length/${user.id}`)
        .then((response) => setWishlistCount(response.data.wishlist_length ?? 0))
        .catch((error) => {
          if (error.response?.status === 404) setWishlistCount(0);
          else console.error("Error fetching wishlist:", error);
        });
    };
    refreshCounts();
    window.addEventListener(COUNTS_CHANGED, refreshCounts);
    return () => window.removeEventListener(COUNTS_CHANGED, refreshCounts);
  }, [user?.id]);

  // The session user is saved at login. Refresh its name and photo once per
  // load, so a change made on another device (or before the photo existed)
  // shows up here too.
  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;
    axiosInstance
      .get(`/users/user/${user.id}`)
      .then(({ data }) => {
        if (cancelled || !data.user) return;
        dispatch(
          updateUserDetails({
            name: data.user.name,
            profileImage: data.user.profileImage ?? null,
          })
        );
      })
      .catch((error) => console.error("Error refreshing account:", error));
    return () => {
      cancelled = true;
    };
  }, [user?.id, dispatch]);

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

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* Announcement bar, home page only. It scrolls away; the navbar below stays at the top. */}
      {pathname === "/" && (
        <div className="bg-neutral-950 text-white">
          <p className="container mx-auto flex h-9 items-center justify-center gap-1.5 px-4 text-center text-xs sm:px-6 lg:px-8">
            Free delivery on every order.
            <Link
              to="/shop"
              className="rounded-sm font-medium underline underline-offset-4 transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Shop now
            </Link>
          </p>
        </div>
      )}

      <header className="sticky top-0 z-50 w-full border-b bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        {/* Three zones, so the middle one sits in the true centre of the page. */}
        <div className="container mx-auto grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: menu button on phones, logo from tablets up */}
          <div className="flex items-center justify-self-start">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className={cn(
                    "-ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground md:hidden",
                    focusRing
                  )}
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-[300px] flex-col gap-0 p-0 sm:w-[340px]">
                <SheetHeader className="border-b px-5 py-4 text-left">
                  <SheetTitle className="text-base">Menu</SheetTitle>
                  <SheetDescription className="sr-only">Site navigation</SheetDescription>
                </SheetHeader>

                <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-3">
                  <ul className="space-y-1">
                    {MOBILE_NAV_LINKS.map(({ to, label, end }) => (
                      <li key={to}>
                        <NavLink
                          to={to}
                          end={end}
                          onClick={closeMenu}
                          className={({ isActive }) =>
                            cn(
                              "flex h-11 items-center rounded-lg px-3 text-[15px] font-medium transition-colors hover:bg-muted",
                              isActive ? "bg-muted text-foreground" : "text-foreground/80",
                              focusRing
                            )
                          }
                        >
                          {label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>

                  <div className="my-3 border-t" />

                  <ul className="space-y-1">
                    {[
                      { to: "/wishlist", label: "Wishlist", icon: Heart, count: user ? wishlistCount : 0 },
                      { to: "/cart", label: "Cart", icon: ShoppingBag, count: user ? cartCount : 0 },
                      ...(user ? ACCOUNT_LINKS : []),
                    ].map(({ to, label, icon: Icon, count }) => (
                      <li key={to}>
                        <Link
                          to={to}
                          onClick={closeMenu}
                          className={cn(
                            "flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] text-foreground/80 transition-colors hover:bg-muted hover:text-foreground",
                            focusRing
                          )}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                          <span className="flex-1">{label}</span>
                          {count > 0 && (
                            <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-xs font-semibold text-white">
                              {count}
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>

                <div className="border-t p-4">
                  {user ? (
                    <>
                      <div className="mb-3 flex items-center gap-3 px-1">
                        <UserAvatar name={user.name} src={user.profileImage} size={40} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{user.name}</p>
                          {user.email && (
                            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full rounded-full"
                        onClick={() => {
                          closeMenu();
                          setLogoutOpen(true);
                        }}
                      >
                        <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                        Log out
                      </Button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button asChild variant="outline" className="rounded-full">
                        <Link to="/signup" onClick={closeMenu}>Sign up</Link>
                      </Button>
                      <Button asChild className="rounded-full">
                        <Link to="/login" onClick={closeMenu}>Log in</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            <Link
              to="/"
              className={cn("hidden shrink-0 rounded-md md:block", focusRing)}
              aria-label="Cozway home"
            >
              <BrandLogo />
            </Link>
          </div>

          {/* Centre: logo on phones, main links from tablets up */}
          <div className="min-w-0 justify-self-center">
            <Link to="/" className={cn("block rounded-md md:hidden", focusRing)} aria-label="Cozway home">
              <BrandLogo />
            </Link>
            <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
              {NAV_LINKS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      "relative rounded-sm py-1 text-sm font-medium transition-colors hover:text-foreground",
                      "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-foreground after:transition-opacity",
                      isActive
                        ? "text-foreground after:opacity-100"
                        : "text-muted-foreground after:opacity-0",
                      focusRing
                    )
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right: search, wishlist, cart and account. On phones the
              wishlist and account live in the menu. */}
          <div className="-mr-2 flex items-center gap-0.5 justify-self-end md:mr-0">
            <HeaderSearch />
            <IconLink
              to="/wishlist"
              label="Wishlist"
              count={user ? wishlistCount : 0}
              className="hidden md:inline-flex"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
            </IconLink>
            <IconLink to="/cart" label="Cart" count={user ? cartCount : 0}>
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </IconLink>

            {user ? (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className={cn(
                      "ml-1 hidden h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-muted md:inline-flex",
                      focusRing
                    )}
                  >
                    <UserAvatar name={user.name} src={user.profileImage} size={32} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" sideOffset={8}>
                  <DropdownMenuLabel className="font-normal">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    {user.email && (
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    )}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {ACCOUNT_LINKS.map(({ to, label, icon: Icon }) => (
                    <DropdownMenuItem key={to} asChild className="cursor-pointer">
                      <Link to={to}>
                        <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
                        {label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onSelect={() => setLogoutOpen(true)}
                  >
                    <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <IconLink to="/login" label="Log in" className="hidden md:inline-flex">
                <User className="h-5 w-5" aria-hidden="true" />
              </IconLink>
            )}
          </div>
        </div>
      </header>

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
