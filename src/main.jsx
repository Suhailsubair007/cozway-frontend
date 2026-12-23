import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import "@fontsource-variable/inter";
import "@fontsource-variable/outfit";
import "@fontsource-variable/plus-jakarta-sans";
import App from "./App.jsx";
import "./index.css";
import store from "./redux/Store.jsx";
import {
  setupAdminSessionHandling,
  setupUserSessionHandling,
} from "./config/axiosConfig";

setupAdminSessionHandling(store);
setupUserSessionHandling(store);

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    {/* Google sign-in is set up only around the login pages (StoreLayout.jsx). */}
    <App />
  </Provider>
);
