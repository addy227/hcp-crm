import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';

export const fetchHCPs = createAsyncThunk('hcps/fetchAll', async () => {
  const res = await api.get('/hcps/');
  return res.data;
});

export const seedHCPs = createAsyncThunk('hcps/seed', async () => {
  const res = await api.post('/hcps/seed');
  return res.data;
});

const hcpsSlice = createSlice({
  name: 'hcps',
  initialState: {
    items: [],
    status: 'idle',
    selected: null,
  },
  reducers: {
    selectHCP: (state, action) => {
      state.selected = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending, (state) => { state.status = 'loading'; })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(seedHCPs.fulfilled, (state) => {
        state.status = 'idle'; // trigger refetch
      });
  },
});

export const { selectHCP } = hcpsSlice.actions;
export default hcpsSlice.reducer;
