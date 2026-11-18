import { useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { loadState, saveState, STORAGE_KEY } from './persistence';
import { reducer } from './reducer';
import type { DemoState } from './types';
import { StoreContext } from './useStore';

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: DemoState }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initial ?? loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  // If the demo is open in two tabs, reload when the other one saves.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
