import { createSlice } from "@reduxjs/toolkit";
import Cookies from "js-cookie";  // Import js-cookie

// A corrupt adminInfo entry must not crash the whole app on start-up.
const loadAdminInfo = () => {
  try {
    return JSON.parse(localStorage.getItem("adminInfo")) ?? null;
  } catch {
    localStorage.removeItem("adminInfo");
    return null;
  }
};

const initialState = {
  adminInfo: loadAdminInfo(),
};

const adminSlice = createSlice({
  name: "admin",
  initialState,
  reducers: {
    setAdminDetails: (state, action) => {
      state.adminInfo = action.payload;
      localStorage.setItem("adminInfo", JSON.stringify(action.payload));
    },
    logoutAdmin: (state) => {
      state.adminInfo = null;
      localStorage.removeItem("adminInfo");

      // Clear the accessToken and refreshToken cookies
      Cookies.remove("accessToken");
      Cookies.remove("refreshToken");
    },
  },
});

export const { setAdminDetails, logoutAdmin } = adminSlice.actions;

export default adminSlice.reducer;
