import type { SupabaseClient } from "@supabase/supabase-js";

export const MAX_ORDER_LINES = 18;
export const MAX_LINE_QUANTITY = 10;
const MAX_QUOTE_COP = 999_999_999;
const uuidPattern = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const skuPattern = /^[a-z0-9-]{1,64}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isIntegerBetween = (value: unknown, min: number, max: number): value is number =>
  Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max;

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && uuidPattern.test(value);

export interface OrderLine {
  sku: string;
  quantity: number;
  quote: number;
}

export interface OrderItem {
  sku: string;
  name: string;
  quantity: number;
  unit_price_cop: number;
}

export interface Order {
  id: string;
  requestId: string;
  createdAt: string;
  totalCop: number;
  items: OrderItem[];
}

export interface PendingOrder {
  owner: string;
  key: string;
  requestId: string;
  lines: OrderLine[];
}

export interface CatalogueProductLike {
  precio: number;
  variantes: readonly { id: string; unitPriceCop?: number }[];
}

export interface AvailabilityVariant {
  disponible: boolean;
  stock: number;
  quote: number;
}

export type AvailabilitySnapshot =
  | { confirmed: false }
  | { confirmed: true; variants: Record<string, AvailabilityVariant> };

export interface CheckoutPorts {
  readPending: () => Promise<unknown>;
  writePending: (pending: PendingOrder) => Promise<void>;
  clearPending: () => Promise<void>;
  checkAvailability: () => Promise<AvailabilitySnapshot>;
  placeOrder: (
    requestId: string,
    lines: OrderLine[],
  ) => Promise<{ data: unknown; error: unknown }>;
  createRequestId?: () => string;
}

export type OrderFailure = "stock" | "price" | "auth" | "invalid" | "unknown";

export type CheckoutResult =
  | { status: "confirmed"; orderId: string; lines: OrderLine[] }
  | { status: "inventory-unconfirmed"; message: string }
  | { status: "changed"; message: string }
  | { status: "rejected"; reason: OrderFailure; message: string }
  | { status: "uncertain"; message: string };

export const orderMessages = {
  stock: "Alguna variante ya no tiene unidades suficientes. Revisa las cantidades y vuelve a intentar.",
  price: "El precio cambió en el servidor. El pedido no fue registrado.",
  auth: "Tu sesión ya no es válida. Inicia sesión de nuevo; no se registró ningún pedido.",
  invalid: "No pudimos validar el pedido. Revisa la bolsa e inténtalo de nuevo.",
  unconfirmed:
    "No se pudo comprobar el inventario. Tu bolsa se conserva; inténtalo al recuperar la conexión.",
  changed:
    "Se actualizó el precio o la disponibilidad. Revisa la bolsa antes de registrar el pedido.",
  storage:
    "No pudimos preparar el pedido de forma segura en este dispositivo. No se registró nada; inténtalo de nuevo.",
  uncertain: "No se pudo confirmar el pedido. Puedes reintentar con la misma bolsa.",
  confirmation:
    "No pudimos verificar la confirmación del pedido. Reintenta con la misma bolsa para consultar el registro.",
  confirmed: "Pedido registrado sin cobro.",
  offline: "Sin conexión con Supabase. La bolsa se conserva; revisa tu conexión e inténtalo de nuevo.",
  listError: "No pudimos cargar tus pedidos. Revisa tu conexión e inténtalo de nuevo.",
  detailError: "No pudimos cargar este pedido. Revisa tu conexión e inténtalo de nuevo.",
  contract: "La respuesta de pedidos no coincide con los datos esperados.",
  authRequired: "Inicia sesión para ver tus pedidos.",
  unconfigured: "Supabase no está configurado en esta compilación; los pedidos no están disponibles.",
  missing: "El pedido solicitado no es válido.",
} as const;

export class OrderContractError extends Error {
  constructor() {
    super("Invalid order contract");
    this.name = "OrderContractError";
  }
}

export function createRequestId(random: () => number = Math.random): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (token) => {
    const nibble = Math.floor(random() * 16) & 0xf;
    return (token === "x" ? nibble : (nibble & 0x3) | 0x8).toString(16);
  });
}

export function normalizeOrderLines(value: unknown): OrderLine[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_ORDER_LINES) {
    return null;
  }

  const lines: OrderLine[] = [];
  const skus = new Set<string>();
  for (const entry of value) {
    if (!isRecord(entry)) return null;
    const { sku, quantity, quote } = entry;
    if (
      typeof sku !== "string" ||
      !skuPattern.test(sku) ||
      skus.has(sku) ||
      !isIntegerBetween(quantity, 1, MAX_LINE_QUANTITY) ||
      !isIntegerBetween(quote, 1, MAX_QUOTE_COP)
    ) {
      return null;
    }
    skus.add(sku);
    lines.push({ sku, quantity, quote });
  }

  return lines.sort((left, right) =>
    left.sku < right.sku ? -1 : left.sku > right.sku ? 1 : 0,
  );
}

export function buildOrderLines(
  cart: Record<string, number>,
  products: readonly CatalogueProductLike[],
): OrderLine[] {
  const lines: OrderLine[] = [];
  for (const product of products) {
    for (const variant of product.variantes) {
      const quantity = cart[variant.id];
      const quote = variant.unitPriceCop ?? product.precio;
      if (!isIntegerBetween(quantity, 1, MAX_LINE_QUANTITY)) continue;
      if (!isIntegerBetween(quote, 1, MAX_QUOTE_COP)) continue;
      lines.push({ sku: variant.id, quantity, quote });
    }
  }
  return normalizeOrderLines(lines) ?? [];
}

export function orderKey(owner: string, lines: readonly OrderLine[]): string {
  return JSON.stringify([owner, lines]);
}

export function createPendingOrder(
  owner: string,
  linesValue: readonly OrderLine[],
  createId: () => string = createRequestId,
): PendingOrder | null {
  if (typeof owner !== "string" || !owner) return null;
  const lines = normalizeOrderLines(linesValue);
  if (!lines) return null;
  const requestId = createId();
  if (!isUuid(requestId)) return null;
  return { owner, key: orderKey(owner, lines), requestId, lines };
}

export function parsePendingOrder(value: unknown): PendingOrder | null {
  if (typeof value === "string") {
    try {
      return parsePendingOrder(JSON.parse(value));
    } catch {
      return null;
    }
  }
  if (!isRecord(value)) return null;
  const { owner, key, requestId } = value;
  const lines = normalizeOrderLines(value.lines);
  if (typeof owner !== "string" || !owner || !isUuid(requestId) || !lines) return null;
  if (typeof key !== "string" || key !== orderKey(owner, lines)) return null;
  return { owner, key, requestId, lines };
}

export function pendingOrderMatches(
  pending: PendingOrder,
  owner: string,
  lines: readonly OrderLine[],
): boolean {
  return pending.owner === owner && pending.key === orderKey(owner, lines);
}

export function validateAvailability(
  lines: readonly OrderLine[],
  snapshot: AvailabilitySnapshot,
): "unconfirmed" | "changed" | null {
  if (!snapshot.confirmed) return "unconfirmed";
  for (const line of lines) {
    const variant = snapshot.variants[line.sku];
    if (
      !variant ||
      variant.disponible !== true ||
      !Number.isSafeInteger(variant.stock) ||
      variant.stock < line.quantity ||
      variant.quote !== line.quote
    ) {
      return "changed";
    }
  }
  return null;
}

export function classifyOrderError(error: unknown): {
  definitive: boolean;
  reason: OrderFailure;
  message: string;
} {
  const code = isRecord(error) && typeof error.code === "string" ? error.code : "";
  if (code === "P0001") {
    return { definitive: true, reason: "stock", message: orderMessages.stock };
  }
  if (code === "P0002") {
    return { definitive: true, reason: "price", message: orderMessages.price };
  }
  if (code === "42501") {
    return { definitive: true, reason: "auth", message: orderMessages.auth };
  }
  if (code === "22023") {
    return { definitive: true, reason: "invalid", message: orderMessages.invalid };
  }
  return { definitive: false, reason: "unknown", message: orderMessages.uncertain };
}

async function clearPendingQuietly(ports: CheckoutPorts): Promise<void> {
  try {
    await ports.clearPending();
  } catch {
    /* A confirmed order is idempotent; a stale pending row is safe to retry. */
  }
}

export async function runCheckout(
  owner: string,
  linesValue: unknown,
  ports: CheckoutPorts,
): Promise<CheckoutResult> {
  if (typeof owner !== "string" || !owner) {
    return { status: "rejected", reason: "auth", message: orderMessages.auth };
  }
  const lines = normalizeOrderLines(linesValue);
  if (!lines) {
    return { status: "rejected", reason: "invalid", message: orderMessages.invalid };
  }

  let pending: PendingOrder | null;
  try {
    pending = parsePendingOrder(await ports.readPending());
  } catch {
    return { status: "uncertain", message: orderMessages.storage };
  }
  if (pending && !pendingOrderMatches(pending, owner, lines)) pending = null;

  if (!pending) {
    let availability: AvailabilitySnapshot;
    try {
      availability = await ports.checkAvailability();
    } catch {
      return { status: "inventory-unconfirmed", message: orderMessages.unconfirmed };
    }

    const problem = validateAvailability(lines, availability);
    if (problem === "unconfirmed") {
      return { status: "inventory-unconfirmed", message: orderMessages.unconfirmed };
    }
    if (problem === "changed") {
      return { status: "changed", message: orderMessages.changed };
    }

    pending = createPendingOrder(owner, lines, ports.createRequestId);
    if (!pending) {
      return { status: "rejected", reason: "invalid", message: orderMessages.invalid };
    }
    try {
      await ports.writePending(pending);
    } catch {
      return { status: "uncertain", message: orderMessages.storage };
    }
  }

  let response: { data: unknown; error: unknown };
  try {
    response = await ports.placeOrder(pending.requestId, pending.lines);
  } catch {
    return { status: "uncertain", message: orderMessages.uncertain };
  }

  if (response.error) {
    const classified = classifyOrderError(response.error);
    if (classified.definitive) {
      await clearPendingQuietly(ports);
      return {
        status: "rejected",
        reason: classified.reason,
        message: classified.message,
      };
    }
    return { status: "uncertain", message: orderMessages.uncertain };
  }

  if (!isUuid(response.data)) {
    return { status: "uncertain", message: orderMessages.confirmation };
  }

  await clearPendingQuietly(ports);
  return { status: "confirmed", orderId: response.data, lines: pending.lines };
}

export function remainingCart(
  cart: Record<string, number>,
  lines: readonly OrderLine[],
): Record<string, number> {
  const next = { ...cart };
  for (const line of lines) {
    const remaining = (next[line.sku] ?? 0) - line.quantity;
    if (remaining > 0) next[line.sku] = remaining;
    else delete next[line.sku];
  }
  return next;
}

export function parseOrderItem(value: unknown): OrderItem | null {
  if (!isRecord(value)) return null;
  const { sku, name, quantity, unit_price_cop: unitPrice } = value;
  if (typeof sku !== "string" || !skuPattern.test(sku)) return null;
  if (typeof name !== "string" || !name.trim() || name.length > 200) return null;
  if (!isIntegerBetween(quantity, 1, MAX_LINE_QUANTITY)) return null;
  if (!isIntegerBetween(unitPrice, 1, MAX_QUOTE_COP)) return null;
  return { sku, name, quantity, unit_price_cop: unitPrice };
}

export function parseOrder(value: unknown): Order | null {
  if (!isRecord(value)) return null;
  const { id, request_id: requestId, created_at: createdAt, total_cop: totalCop } = value;
  if (!isUuid(id) || !isUuid(requestId)) return null;
  if (typeof createdAt !== "string" || Number.isNaN(Date.parse(createdAt))) return null;
  if (!isIntegerBetween(totalCop, 1, Number.MAX_SAFE_INTEGER)) return null;
  if (!Array.isArray(value.items) || value.items.length < 1 || value.items.length > MAX_ORDER_LINES) {
    return null;
  }

  const items: OrderItem[] = [];
  const skus = new Set<string>();
  for (const entry of value.items) {
    const item = parseOrderItem(entry);
    if (!item || skus.has(item.sku)) return null;
    skus.add(item.sku);
    items.push(item);
  }

  const total = items.reduce(
    (sum, item) => sum + item.unit_price_cop * item.quantity,
    0,
  );
  if (!Number.isSafeInteger(total) || total !== totalCop) return null;

  return { id, requestId, createdAt, totalCop, items };
}

export function parseOrders(value: unknown): Order[] | null {
  if (!Array.isArray(value) || value.length > 100) return null;
  const orders: Order[] = [];
  for (const row of value) {
    const order = parseOrder(row);
    if (!order) return null;
    orders.push(order);
  }
  return orders;
}

export function orderItemCount(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function orderReference(id: string): string {
  return id.slice(0, 8).toLocaleUpperCase("es-CO");
}

export function canApplyOrders(
  owner: string,
  sessionReady: boolean,
  currentUserId: string | null,
): boolean {
  return Boolean(owner) && sessionReady && currentUserId === owner;
}

const orderColumns = "id, request_id, created_at, total_cop, items";

export async function fetchOrders(
  client: SupabaseClient,
  owner: string,
  limit = 30,
): Promise<Order[]> {
  if (!owner) throw new Error("Order owner is required");
  const safeLimit = Number.isSafeInteger(limit) ? Math.min(Math.max(limit, 1), 50) : 30;
  const { data, error } = await client
    .from("capverse_orders")
    .select(orderColumns)
    .eq("owner", owner)
    .order("created_at", { ascending: false })
    .limit(safeLimit);
  if (error) throw error;
  const orders = parseOrders(data);
  if (!orders) throw new OrderContractError();
  return orders;
}

export async function fetchOrder(
  client: SupabaseClient,
  owner: string,
  id: string | undefined,
): Promise<Order | null> {
  if (!owner) throw new Error("Order owner is required");
  if (!isUuid(id)) return null;
  const { data, error } = await client
    .from("capverse_orders")
    .select(orderColumns)
    .eq("owner", owner)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (data === null) return null;
  const order = parseOrder(data);
  if (!order || order.id !== id) throw new OrderContractError();
  return order;
}

export function ordersErrorMessage(error: unknown, action: "list" | "detail"): string {
  if (error instanceof OrderContractError) return orderMessages.contract;
  const offline =
    error instanceof TypeError || (isRecord(error) && error.status === 0);
  if (offline) return orderMessages.offline;
  return action === "list" ? orderMessages.listError : orderMessages.detailError;
}
