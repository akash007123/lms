import { createSlice, PayloadAction } from '@reduxjs/toolkit';

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem('scholaris_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  }
  return 'light';
}

interface UiState {
  theme: ThemeMode;
  sidebarOpen: boolean;
  notificationsOpen: boolean;
  searchOpen: boolean;
  toast: { id: number; message: string; kind: 'success' | 'error' | 'info' } | null;
}

const initialState: UiState = {
  theme: getInitialTheme(),
  sidebarOpen: true,
  notificationsOpen: false,
  searchOpen: false,
  toast: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('scholaris_theme', state.theme);
        document.documentElement.classList.toggle('dark', state.theme === 'dark');
      }
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('scholaris_theme', state.theme);
        document.documentElement.classList.toggle('dark', state.theme === 'dark');
      }
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    setNotificationsOpen(state, action: PayloadAction<boolean>) {
      state.notificationsOpen = action.payload;
    },
    setSearchOpen(state, action: PayloadAction<boolean>) {
      state.searchOpen = action.payload;
    },
    showToast(state, action: PayloadAction<{ message: string; kind?: 'success' | 'error' | 'info' }>) {
      state.toast = {
        id: Date.now(),
        message: action.payload.message,
        kind: action.payload.kind || 'info',
      };
    },
    clearToast(state) {
      state.toast = null;
    },
  },
});

export const {
  toggleTheme,
  setTheme,
  setSidebarOpen,
  setNotificationsOpen,
  setSearchOpen,
  showToast,
  clearToast,
} = uiSlice.actions;
export default uiSlice.reducer;
