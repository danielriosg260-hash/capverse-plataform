import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  fetchOrders,
  orderMessages,
  ordersErrorMessage,
  type Order,
} from "@/features/commerce/order-service";

type OrdersStatus = "idle" | "loading" | "ready" | "error";

interface OrdersState {
  owner: string | null;
  status: OrdersStatus;
  orders: Order[];
  error: string | null;
}

const emptyOrders: OrdersState = {
  owner: null,
  status: "idle",
  orders: [],
  error: null,
};

export function useOrders(
  client: SupabaseClient | null,
  owner: string | null,
  limit = 20,
) {
  const [state, setState] = useState<OrdersState>(emptyOrders);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (!owner) {
      setState(emptyOrders);
      return () => {
        active = false;
      };
    }
    if (!client) {
      setState({
        owner,
        status: "error",
        orders: [],
        error: orderMessages.unconfigured,
      });
      return () => {
        active = false;
      };
    }

    setState({ owner, status: "loading", orders: [], error: null });
    void fetchOrders(client, owner, limit).then(
      (orders) => {
        if (active) setState({ owner, status: "ready", orders, error: null });
      },
      (cause: unknown) => {
        if (active) {
          setState({
            owner,
            status: "error",
            orders: [],
            error: ordersErrorMessage(cause, "list"),
          });
        }
      },
    );

    return () => {
      active = false;
    };
  }, [attempt, client, limit, owner]);

  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  // The Member Hub preview stays mounted behind the checkout stack, so refresh
  // when it regains focus instead of waiting for an app restart.
  const focusedOnce = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!focusedOnce.current) {
        focusedOnce.current = true;
        return;
      }
      reload();
    }, [reload]),
  );

  return { ...state, reload };
}
