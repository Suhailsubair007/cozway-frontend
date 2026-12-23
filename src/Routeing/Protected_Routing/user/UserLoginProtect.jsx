import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

// Login, signup and password-reset pages: a logged-in customer goes home.
function UserLoginProtect({ children }) {
  const userInfo = useSelector((state) => state.user.userInfo);
  if (userInfo) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default UserLoginProtect;
