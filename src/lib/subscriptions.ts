import { HOME_SUBSCRIPTIONS } from "@/constants/data";
import { useAuth } from "@clerk/expo";
import { useCallback, useSyncExternalStore } from "react";

// ponytail: in-memory store shared across tabs, keyed by Clerk userId so one account never sees
// another's additions after sign-out/sign-in. Resets on reload; swap for persisted/server state when that exists.
const byUser = new Map<string, Subscription[]>();
const EMPTY: Subscription[] = [];
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const listFor = (userId: string) => byUser.get(userId) ?? HOME_SUBSCRIPTIONS;

export const useSubscriptions = () => {
  const { userId } = useAuth();
  const subscriptions = useSyncExternalStore(subscribe, () => (userId ? listFor(userId) : EMPTY));
  const addSubscription = useCallback(
    (subscription: Subscription) => {
      if (!userId) return;
      byUser.set(userId, [subscription, ...listFor(userId)]);
      listeners.forEach((listener) => listener());
    },
    [userId]
  );
  return { subscriptions, addSubscription };
};
