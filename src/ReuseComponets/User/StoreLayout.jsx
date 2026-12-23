import { Suspense, useLayoutEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import Footer from "@/ReuseComponets/User/Footer";
import Header from "@/ReuseComponets/User/Header";

const GOOGLE_CLIENT_ID =
  "513679672294-fpkd33ian9rm0r99p98311tl4g42ulsm.apps.googleusercontent.com";

// Shown in the page area while a page's code downloads (the first visit to
// a page; later visits reuse it). Shaped like most store pages: a title and
// a row of product-sized blocks, so the footer doesn't jump up and back.
export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="container mx-auto min-h-[70vh] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8"
    >
      <div className="h-7 w-40 animate-pulse rounded bg-muted" />
      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={i >= 2 ? "hidden md:block" : undefined}>
            <div className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
            <div className="mt-2.5 h-4 w-3/4 animate-pulse rounded bg-muted" />
            <div className="mt-1.5 h-4 w-1/3 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

// A new page starts at the top. Back and Forward keep the browser's scroll
// position, and changes within a page (shop filters, page numbers) don't
// scroll at all, because only the path is watched. Runs before paint, so the
// new page never shows at the old page's scroll position first.
export function ScrollToTop() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
    // Only a change of path should scroll; navigationType is read, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}

// The storefront: the header and footer stay mounted from page to page, so
// they don't flash or refetch the cart and wishlist badges on every click.
// Only the page area waits for a page's code.
export default function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}

// Login, signup and password-reset pages: full-page AuthLayout, no site
// header. Google's sign-in script loads only here, not on every store page.
// While a page's code loads, the screen stays plain white instead of
// flashing a spinner.
export function AuthPagesLayout() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <Suspense fallback={<div className="min-h-screen bg-white" aria-busy="true" />}>
        <Outlet />
      </Suspense>
    </GoogleOAuthProvider>
  );
}
