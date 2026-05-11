import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';

export const sendChatMessage = createAsyncThunk(
  'chat/send',
  async ({ message, sessionId, hcpId, context }) => {
    const res = await api.post('/chat/', {
      message,
      session_id: sessionId,
      hcp_id: hcpId,
      context: context || {},
    });
    return res.data;
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],       // { role: 'user'|'assistant', content, timestamp }
    sessionId: null,
    status: 'idle',
    lastExtracted: null,
    lastAction: null,
  },
  reducers: {
    addUserMessage: (state, action) => {
      state.messages.push({
        role: 'user',
        content: action.payload,
        timestamp: new Date().toISOString(),
      });
    },
    resetChat: (state) => {
      state.messages = [];
      state.sessionId = null;
      state.lastExtracted = null;
      state.lastAction = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.status = 'idle';
        state.sessionId = action.payload.session_id;
        state.lastExtracted = action.payload.extracted_data;
        state.lastAction = action.payload.action_taken;
        state.messages.push({
          role: 'assistant',
          content: action.payload.reply,
          timestamp: new Date().toISOString(),
          extractedData: action.payload.extracted_data,
          actionTaken: action.payload.action_taken,
        });
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.status = 'failed';
        state.messages.push({
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date().toISOString(),
          isError: true,
        });
      });
  },
});

export const { addUserMessage, resetChat } = chatSlice.actions;
export default chatSlice.reducer;
