import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

// Pages for logged-in customers. Anyone else goes to the login page, which
// sends them back here after they log in.
function UserPrivate({ children }) {
  const userInfo = useSelector((state) => state.user.userInfo);
  const location = useLocation();

  if (!userInfo) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return children;
}

export default UserPrivate;
