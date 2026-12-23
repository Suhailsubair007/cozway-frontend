import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

export function AdminLoginProtect({ children }) {
  const admin = useSelector((state) => state.admin.adminInfo);

  // A stale adminInfo (server session already gone) is cleared by the axios
  // interceptor on the dashboard's first admin request, which sends the admin
  // back here with adminInfo empty, so this cannot loop.
  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return children;
}

export default AdminLoginProtect;
