import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';

export const fetchInteractions = createAsyncThunk(
  'interactions/fetchAll',
  async () => {
    const res = await api.get('/interactions/');
    return res.data;
  }
);

export const createInteraction = createAsyncThunk(
  'interactions/create',
  async (payload) => {
    const res = await api.post('/interactions/', payload);
    return res.data;
  }
);

export const updateInteraction = createAsyncThunk(
  'interactions/update',
  async ({ id, data }) => {
    const res = await api.patch(`/interactions/${id}`, data);
    return res.data;
  }
);

export const deleteInteraction = createAsyncThunk(
  'interactions/delete',
  async (id) => {
    await api.delete(`/interactions/${id}`);
    return id;
  }
);

const interactionsSlice = createSlice({
  name: 'interactions',
  initialState: {
    items: [],
    status: 'idle',
    error: null,
    selected: null,
  },
  reducers: {
    selectInteraction: (state, action) => {
      state.selected = action.payload;
    },
    clearSelected: (state) => {
      state.selected = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInteractions.pending, (state) => { state.status = 'loading'; })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      .addCase(createInteraction.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateInteraction.fulfilled, (state, action) => {
        const idx = state.items.findIndex(i => i.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteInteraction.fulfilled, (state, action) => {
        state.items = state.items.filter(i => i.id !== action.payload);
      });
  },
});

export const { selectInteraction, clearSelected } = interactionsSlice.actions;
export default interactionsSlice.reducer;
