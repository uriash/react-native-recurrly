import { HOME_SUBSCRIPTIONS } from "@/constants/data";
import { useSyncExternalStore } from "react";

// ponytail: in-memory store shared across tabs; resets on reload. Swap for persisted/server state when that exists.
let subscriptions: Subscription[] = HOME_SUBSCRIPTIONS;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const addSubscription = (subscription: Subscription) => {
  subscriptions = [subscription, ...subscriptions];
  listeners.forEach((listener) => listener());
};

export const useSubscriptions = () => useSyncExternalStore(subscribe, () => subscriptions);
