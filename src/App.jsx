import { Suspense, lazy, useEffect } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import UserRoute from "./Routeing/UserRoute";
import AdminProtect from "./Routeing/Protected_Routing/admin/adminProtect";
import AdminLoginProtect from "./Routeing/Protected_Routing/admin/adminLoginProtect";

// The admin panel's code downloads only when an admin page is opened, so
// shoppers never download it.
const AdminRoute = lazy(() => import("./Routeing/AdminRoute"));
const AdminLogin = lazy(() => import("./pages/Admin/AdminLogin"));
const adminFallback = <div className="min-h-screen bg-background" aria-busy="true" />;

// One toaster for the whole admin area, kept outside the route guards so a
// toast survives the switch between the login page and the admin pages (e.g.
// "session expired" just before the redirect, or "logged out" just after).
// Also marks <html> with "admin" on admin pages, which switches on the admin
// typeface (index.css) for the page and for dialogs/menus rendered in portals.
const AdminChrome = () => {
  const pathname = useLocation().pathname.toLowerCase();
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    document.documentElement.classList.toggle("admin", isAdminPath);
  }, [isAdminPath]);

  return isAdminPath ? (
    <Toaster richColors closeButton position="bottom-right" />
  ) : null;
};

const App = () => {
  return (
    // v7_startTransition: while the next page's code loads, the current page
    // stays on screen instead of being swapped for a loading placeholder.
    <Router future={{ v7_startTransition: true }}>
      <Routes>
        <Route
          path="/admin"
          element={
            <AdminLoginProtect>
              <Suspense fallback={adminFallback}>
                <AdminLogin />
              </Suspense>
            </AdminLoginProtect>
          }
        />
        <Route
          path="/admin/*"
          element={
            <AdminProtect>
              <Suspense fallback={adminFallback}>
                <AdminRoute />
              </Suspense>
            </AdminProtect>
          }
        />
        <Route path="/*" element={<UserRoute />} />
      </Routes>
      <AdminChrome />
    </Router>
  );
};

export default App;