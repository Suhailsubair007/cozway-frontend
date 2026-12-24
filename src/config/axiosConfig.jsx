import axios from "axios";
import { notify } from "@/lib/notify";
import { logoutAdmin } from "@/redux/AdminSlice";
import { logoutUser } from "@/redux/UserSlice";

// Login is kept in httpOnly cookies the API sets; withCredentials sends them.
// No token is ever readable or stored by this code.
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
  withCredentials: true,
  timeout: 10000,
});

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

// The two kinds of login. The API keeps them apart: each has its own cookies
// and its own refresh endpoint.
const authRoles = {
  user: {
    refreshPath: "/users/auth/refresh",
    // A 401 from these is about the credentials sent (or the session
    // endpoints themselves), never a reason to refresh or log out.
    authPaths: [
      "/users/login",
      "/users/signup",
      "/users/logout",
      "/users/auth/refresh",
      "/users/auth/logout",
      "/users/auth/google-login",
      "/users/auth/google-signup",
    ],
    selectInfo: (state) => state.user.userInfo,
    logout: logoutUser,
    noticeId: "user-session-ended",
  },
  admin: {
    refreshPath: "/admin/auth/refresh",
    authPaths: [
      "/admin/login",
      "/admin/logout",
      "/admin/auth/refresh",
      "/admin/auth/logout",
    ],
    selectInfo: (state) => state.admin.adminInfo,
    logout: logoutAdmin,
    noticeId: "admin-session-expired",
  },
};

const roleOf = (path) => (isAdminApiPath(path) ? "admin" : "user");

// Codes the API puts on a refusal (backend utils/authSessions.js).
const TOKEN_EXPIRED = "TOKEN_EXPIRED"; // access token gone: refresh and retry
const SESSION_ENDED_MESSAGES = {
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  ACCOUNT_BLOCKED: "Your account is blocked. Please contact support.",
};

// One refresh at a time per role: requests that fail together all wait for
// the same refresh, then retry.
const pendingRefresh = {};
const refreshSession = (role) => {
  pendingRefresh[role] ??= axiosInstance
    .post(authRoles[role].refreshPath)
    .finally(() => {
      delete pendingRefresh[role];
    });
  return pendingRefresh[role];
};

// Logs out on this device; the route guards (UserPrivate, AdminProtect) then
// send the person to the login page, which brings customers back afterwards.
const endSession = (store, role, code) => {
  const { logout, noticeId } = authRoles[role];
  store.dispatch(logout());
  notify.error(
    SESSION_ENDED_MESSAGES[code] ?? SESSION_ENDED_MESSAGES.SESSION_EXPIRED,
    { id: noticeId }
  );
  // The page that sent the request is being unmounted by the redirect. Leave
  // its promise pending so it doesn't also show its own error message.
  return new Promise(() => {});
};

// Keeps customers and admins logged in across access-token expiry, and logs
// them out on this device when the API says their session has ended.
export const setupAuthInterceptors = (store) => {
  axiosInstance.interceptors.request.use((config) => {
    // Remember which login sent the request, so a late reply from an old
    // session cannot log out someone who has logged in again since.
    const path = getApiPath(config);
    if (path !== null) {
      config.authSession = authRoles[roleOf(path)].selectInfo(store.getState());
    }
    return config;
  });

  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const { config, response } = error;
      const path = config ? getApiPath(config) : null;
      if (!response || path === null) return Promise.reject(error);

      const role = roleOf(path);
      const { selectInfo, authPaths } = authRoles[role];
      const info = selectInfo(store.getState());
      const code = response.data?.code;

      // Logged out on this device, a reply to an older login, or a login or
      // session request: leave it to the page that sent it.
      if (
        !info ||
        info !== config.authSession ||
        authPaths.includes(path.toLowerCase())
      ) {
        return Promise.reject(error);
      }

      if (code === TOKEN_EXPIRED && !config.authRetried) {
        try {
          await refreshSession(role);
        } catch (refreshError) {
          const status = refreshError.response?.status;
          // 401/403: the session is really over. Anything else (offline,
          // server error, rate limit) may pass, so stay logged in.
          if (status === 401 || status === 403) {
            return endSession(store, role, refreshError.response.data?.code);
          }
          return Promise.reject(error);
        }
        config.authRetried = true;
        return axiosInstance(config);
      }

      if (code === TOKEN_EXPIRED || SESSION_ENDED_MESSAGES[code]) {
        return endSession(store, role, code);
      }
      return Promise.reject(error);
    }
  );
};

export default axiosInstance;
