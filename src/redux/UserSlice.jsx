import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  userInfo: localStorage.getItem("userInfo")
    ? JSON.parse(localStorage.getItem("userInfo"))
    : null,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUserDetails: (state, action) => {
      state.userInfo = action.payload;
      localStorage.setItem("userInfo", JSON.stringify(action.payload));
    },
    // Merges changed fields (e.g. a new name or photo) into the session user.
    updateUserDetails: (state, action) => {
      if (!state.userInfo) return;
      state.userInfo = { ...state.userInfo, ...action.payload };
      localStorage.setItem("userInfo", JSON.stringify(state.userInfo));
    },
    logoutUser: (state) => {
      (state.userInfo = null), localStorage.removeItem("userInfo");
    },
  },
});

export const { setUserDetails, updateUserDetails, logoutUser } = userSlice.actions;

export default userSlice.reducer;