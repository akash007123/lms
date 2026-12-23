import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser } from '../types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  institutionOverride: string | null;
  bootstrapped: boolean;
}

const initialState: AuthState = {
  token: null,
  user: null,
  institutionOverride: null,
  bootstrapped: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(
      state,
      action: PayloadAction<{ token: string; user: AuthUser; institutionOverride?: string | null }>
    ) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.institutionOverride = action.payload.institutionOverride ?? null;
      state.bootstrapped = true;
    },
    clearSession(state) {
      state.token = null;
      state.user = null;
      state.institutionOverride = null;
      state.bootstrapped = true;
    },
    setBootstrapped(state, action: PayloadAction<boolean>) {
      state.bootstrapped = action.payload;
    },
    setInstitutionOverride(state, action: PayloadAction<string | null>) {
      state.institutionOverride = action.payload;
    },
  },
});

export const { setSession, clearSession, setBootstrapped, setInstitutionOverride } = authSlice.actions;
export default authSlice.reducer;
