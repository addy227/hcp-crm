import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    logMode: 'form',        // 'form' | 'chat'
    sidebarOpen: true,
    notification: null,     // { type, message }
  },
  reducers: {
    setLogMode: (state, action) => {
      state.logMode = action.payload;
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    showNotification: (state, action) => {
      state.notification = action.payload;
    },
    clearNotification: (state) => {
      state.notification = null;
    },
  },
});

export const { setLogMode, toggleSidebar, showNotification, clearNotification } = uiSlice.actions;
export default uiSlice.reducer;
