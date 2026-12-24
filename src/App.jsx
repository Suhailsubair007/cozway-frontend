import { Suspense, lazy, useEffect } from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import FeedbackHost from "@/components/feedback/FeedbackHost";
import UserRoute from "./Routeing/UserRoute";
import AdminProtect from "./Routeing/Protected_Routing/admin/adminProtect";
import AdminLoginProtect from "./Routeing/Protected_Routing/admin/adminLoginProtect";

// The admin panel's code downloads only when an admin page is opened, so
// shoppers never download it.
const AdminRoute = lazy(() => import("./Routeing/AdminRoute"));
const AdminLogin = lazy(() => import("./pages/Admin/AdminLogin"));
const adminFallback = <div className="min-h-screen bg-background" aria-busy="true" />;

// Marks <html> with "admin" on admin pages, which switches on the admin
// typeface (index.css) for the page and for dialogs/menus rendered in portals.
const AdminChrome = () => {
  const pathname = useLocation().pathname.toLowerCase();
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    document.documentElement.classList.toggle("admin", isAdminPath);
  }, [isAdminPath]);

  return null;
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
      {/* Success and error messages for the whole app (lib/notify), kept
          outside the route guards so one survives a redirect, e.g. "session
          expired" just before the login page. */}
      <FeedbackHost />
    </Router>
  );
};

export default App;