import { combineReducers, configureStore } from '@reduxjs/toolkit';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import { reduxPersistStorage } from '@/core/storage/appStorage';
import sessionReducer from './sessionSlice';
import settingsReducer from './settingsSlice';

const rootReducer = combineReducers({
  session: sessionReducer,
  settings: settingsReducer,
  // Register feature slices here as you add features under src/features/<name>/presentation/state
});

const persistedReducer = persistReducer(
  {
    key: 'root',
    storage: reduxPersistStorage,
    // Security rule: NEVER persist tokens or sensitive session data here.
    whitelist: ['settings'],
  },
  rootReducer,
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
