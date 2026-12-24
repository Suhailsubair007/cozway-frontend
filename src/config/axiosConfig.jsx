import axios from "axios";
import { notify } from "@/lib/notify";
import { logoutAdmin } from "@/redux/AdminSlice";
import { logoutUser } from "@/redux/UserSlice";

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
  withCredentials: true,
  timeout: 10000,
});

// Admin endpoints whose 401/403 does not mean "session expired": a failed
// login is a 401 for wrong credentials, and logout cleans up by itself.
const ADMIN_AUTH_PATHS = ["/admin/login", "/admin/logout"];
const SESSION_EXPIRED_NOTICE_ID = "admin-session-expired";

// Path of a request relative to the API base URL, without query string or
// trailing slash, e.g. "/admin/orders" for "/admin/orders?page=1".
// Returns null for absolute URLs that point at another server.
export const getApiPath = (config = {}) => {
  let url = config.url || "";
  const baseURL = (config.baseURL || "").replace(/\/+$/, "");

  if (/^[a-z][a-z\d+.-]*:\/\//i.test(url)) {
    if (!baseURL || !url.startsWith(baseURL)) return null;
    url = url.slice(baseURL.length);
  }

  const path = url.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
  return `/${path}`;
};

export const isAdminApiPath = (path) =>
  typeof path === "string" && /^\/admin(\/|$)/i.test(path);

// True when an admin API call failed because the admin session is gone
// (adminAuth answers 401 without a valid admin token, 403 for a bad refresh token).
export const isAdminSessionError = (error) => {
  const status = error?.response?.status;
  if (status !== 401 && status !== 403) return false;

  const path = getApiPath(error.config);
  return (
    isAdminApiPath(path) && !ADMIN_AUTH_PATHS.includes(path.toLowerCase())
  );
};

// Logs the admin out on the client when the server says the admin session is
// gone. Customer (/users/*) requests are passed through untouched.
export const setupAdminSessionHandling = (store) => {
  axiosInstance.interceptors.request.use((config) => {
    // Remember which admin session sent the request, so a late 401 from an old
    // session cannot log out an admin who has logged in again since.
    if (isAdminApiPath(getApiPath(config))) {
      config.adminSession = store.getState().admin.adminInfo;
    }
    return config;
  });

  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (!isAdminSessionError(error)) return Promise.reject(error);

      const { adminInfo } = store.getState().admin;
      if (adminInfo && adminInfo === error.config.adminSession) {
        // Clearing adminInfo makes AdminProtect redirect to the login page.
        store.dispatch(logoutAdmin());
        notify.error("Your session has expired. Please log in again.", {
          id: SESSION_EXPIRED_NOTICE_ID,
        });
      }

      // The page that sent this request is being unmounted by the redirect.
      // Leave its promise pending so it doesn't also show its own error message.
      return new Promise(() => {});
    },
  );
};

// Codes verifyUser (backend middleware/userAuth.js) sends when the customer's
// session is gone: logged out, expired, account deleted, or account blocked.
const USER_SESSION_MESSAGES = {
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  ACCOUNT_BLOCKED: "Your account is blocked. Please contact support.",
};
const USER_SESSION_NOTICE_ID = "user-session-ended";

// Logs the customer out on the client when the server says their session is
// gone; UserPrivate then sends them to the login page, which brings them back
// after they log in. Other errors are passed through untouched.
export const setupUserSessionHandling = (store) => {
  axiosInstance.interceptors.request.use((config) => {
    // As for admins: a late reply from an old session must not log out a
    // customer who has logged in again since.
    if (!isAdminApiPath(getApiPath(config))) {
      config.userSession = store.getState().user.userInfo;
    }
    return config;
  });

  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      const message = USER_SESSION_MESSAGES[error?.response?.data?.code];
      const { userInfo } = store.getState().user;
      if (!message || !userInfo || userInfo !== error.config?.userSession) {
        return Promise.reject(error);
      }

      store.dispatch(logoutUser());
      notify.error(message, { id: USER_SESSION_NOTICE_ID });

      // A protected page that sent this request is being unmounted by the
      // redirect. Leave its promise pending so it doesn't also show its own
      // error message.
      return new Promise(() => {});
    },
  );
};

export default axiosInstance;
