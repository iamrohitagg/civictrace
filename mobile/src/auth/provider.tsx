import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';
import { supabase } from './supabase';

const Auth = createContext<{ session: Session | null; ready: boolean }>({
  session: null,
  ready: false,
});
export const useAuth = () => useContext(Auth);

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState({
    session: null as Session | null,
    ready: !supabase,
  });

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      setState({ session, ready: true });
    });
    const refresh = (status: string) => {
      if (status === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    };
    refresh(AppState.currentState);
    const listener = AppState.addEventListener('change', refresh);
    return () => {
      listener.remove();
      subscription.unsubscribe();
      void client.auth.stopAutoRefresh();
    };
  }, []);

  return <Auth.Provider value={state}>{children}</Auth.Provider>;
}
