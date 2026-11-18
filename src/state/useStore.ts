import { createContext, useContext } from 'react';
import type { Action } from './reducer';
import type { DemoState } from './types';

export type Store = { state: DemoState; dispatch: (a: Action) => void };

export const StoreContext = createContext<Store | null>(null);

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>');
  return store;
}
