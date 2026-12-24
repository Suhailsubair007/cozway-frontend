import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import axiosInstance from "@/config/axiosConfig";
import { notify } from "@/lib/notify";
import { logoutUser } from "@/redux/UserSlice";

// Logs the customer out: the API ends the session and clears its cookies.
// The session ends on this device even if the API can't be reached.
export function useUserLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return useCallback(async () => {
    let serverLoggedOut = true;
    try {
      await axiosInstance.post("/users/auth/logout");
    } catch (err) {
      serverLoggedOut = false;
      console.error("Logout error:", err);
    }

    dispatch(logoutUser());
    navigate("/");
    if (serverLoggedOut) {
      notify.success("You're logged out.");
    } else {
      notify.warning("Logged out on this device, but the server could not be reached.");
    }
  }, [dispatch, navigate]);
}
