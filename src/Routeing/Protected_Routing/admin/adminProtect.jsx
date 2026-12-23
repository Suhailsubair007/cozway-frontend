import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

export function AdminProtect({ children }) {
  const admin = useSelector((state) => state.admin.adminInfo);

  // Also runs when the session expires mid-visit: the axios interceptor clears
  // adminInfo and this redirect takes the admin to the login page.
  if (!admin) {
    return <Navigate to="/admin" replace />;
  }
  return children;
}

export default AdminProtect;
