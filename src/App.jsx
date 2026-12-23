import {
  BrowserRouter as Router,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import AdminRoute from "./Routeing/AdminRoute";
import UserRoute from "./Routeing/UserRoute";
import AdminLogin from "./pages/Admin/AdminLogin";
import AdminProtect from "./Routeing/Protected_Routing/admin/adminProtect";
import AdminLoginProtect from "./Routeing/Protected_Routing/admin/adminLoginProtect";

// One toaster for the whole admin area, kept outside the route guards so a
// toast survives the switch between the login page and the admin pages (e.g.
// "session expired" just before the redirect, or "logged out" just after).
const AdminToaster = () => {
  const pathname = useLocation().pathname.toLowerCase();
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  return isAdminPath ? <Toaster richColors position="bottom-center" /> : null;
};

const App = () => {
  return (
    <Router>
      <Routes>
        <Route
          path="/admin"
          element={
            <AdminLoginProtect>
              <AdminLogin />
            </AdminLoginProtect>
          }
        />
        <Route
          path="/admin/*"
          element={
            <AdminProtect>
              <AdminRoute />
            </AdminProtect>
          }
        />
        <Route path="/*" element={<UserRoute />} />
      </Routes>
      <AdminToaster />
    </Router>
  );
};

export default App;