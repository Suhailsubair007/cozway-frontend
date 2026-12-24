import { createSlice } from "@reduxjs/toolkit";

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
    // The login cookies are httpOnly: only the API can clear them (logout).
    logoutAdmin: (state) => {
      state.adminInfo = null;
      localStorage.removeItem("adminInfo");
    },
  },
});

export const { setAdminDetails, logoutAdmin } = adminSlice.actions;

export default adminSlice.reducer;
