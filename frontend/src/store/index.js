import { configureStore } from '@reduxjs/toolkit';
import interactionsReducer from './interactionsSlice';
import hcpsReducer from './hcpsSlice';
import chatReducer from './chatSlice';
import uiReducer from './uiSlice';

export const store = configureStore({
  reducer: {
    interactions: interactionsReducer,
    hcps: hcpsReducer,
    chat: chatReducer,
    ui: uiReducer,
  },
});

export default store;
