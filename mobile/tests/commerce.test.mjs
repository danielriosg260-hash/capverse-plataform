import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/commerce/order-service.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const sourceUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const {
  MAX_ORDER_LINES,
  buildOrderLines,
  canApplyOrders,
  classifyOrderError,
  createPendingOrder,
  createRequestId,
  fetchOrder,
  fetchOrders,
  isUuid,
  orderKey,
  orderMessages,
  orderReference,
  ordersErrorMessage,
  parseOrder,
  parseOrders,
  parsePendingOrder,
  pendingOrderMatches,
  remainingCart,
  runCheckout,
  validateAvailability,
} = await import(sourceUrl);

const owner = "11111111-1111-4111-8111-111111111111";
const otherOwner = "22222222-2222-4222-8222-222222222222";
const orderId = "33333333-3333-4333-8333-333333333333";
const requestId = "44444444-4444-4444-8444-444444444444";

const lines = [
  { sku: "urban-001-noir", quantity: 2, quote: 189900 },
  { sku: "urban-001-oliva", quantity: 1, quote: 199900 },
];

function product(id, precio, variantes) {
  return { id, precio, variantes };
}

function pendingFor(value, pendingLines = lines) {
  return createPendingOrder(value, pendingLines, () => requestId);
}

function ports(overrides = {}) {
  const calls = {
    readPending: 0,
    writePending: [],
    clearPending: 0,
    checkAvailability: 0,
    placeOrder: [],
  };
  const base = {
    calls,
    readPending: async () => {
      calls.readPending += 1;
      return null;
    },
    writePending: async (pending) => {
      calls.writePending.push(pending);
    },
    clearPending: async () => {
      calls.clearPending += 1;
    },
    checkAvailability: async () => {
      calls.checkAvailability += 1;
      return { confirmed: true, variants: availability() };
    },
    placeOrder: async (id, orderLines) => {
      calls.placeOrder.push({ id, lines: orderLines });
      return { data: orderId, error: null };
    },
    createRequestId: () => requestId,
  };
  return { ...base, ...overrides };
}

function availability(overrides = {}) {
  const variants = {
    "urban-001-noir": { disponible: true, stock: 6, quote: 189900 },
    "urban-001-oliva": { disponible: true, stock: 3, quote: 199900 },
  };
  return { ...variants, ...overrides };
}

function orderRow(overrides = {}) {
  return {
    id: orderId,
    owner,
    request_id: requestId,
    created_at: "2026-12-07T15:04:05.000Z",
    total_cop: 579700,
    items: [
      { sku: "urban-001-noir", name: "Urban Noir", quantity: 2, unit_price_cop: 189900 },
      { sku: "urban-001-oliva", name: "Urban Oliva", quantity: 1, unit_price_cop: 199900 },
    ],
    ...overrides,
  };
}

function mockOrdersClient(response, callLog = []) {
  const query = {
    select(columns) {
      callLog.push(["select", columns]);
      return query;
    },
    eq(field, value) {
      callLog.push(["eq", field, value]);
      return query;
    },
    order(field, options) {
      callLog.push(["order", field, options]);
      return query;
    },
    limit(value) {
      callLog.push(["limit", value]);
      return Promise.resolve(response);
    },
    async maybeSingle() {
      callLog.push(["maybeSingle"]);
      return response;
    },
  };
  return {
    from(table) {
      callLog.push(["from", table]);
      return query;
    },
  };
}

test("request ids are unique v4 UUIDs", () => {
  const ids = new Set();
  for (let index = 0; index < 500; index += 1) {
    const id = createRequestId();
    assert.match(id, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
    ids.add(id);
  }
  assert.equal(ids.size, 500);
  assert.equal(isUuid(requestId), true);
  assert.equal(isUuid("not-a-uuid"), false);
});

test("buildOrderLines maps only valid cart quantities and sorts by sku", () => {
  const products = [
    product("urban-001", 189900, [
      { id: "urban-001-oliva", unitPriceCop: 199900 },
      { id: "urban-001-noir" },
      { id: "urban-001-sin-stock" },
    ]),
  ];

  assert.deepEqual(
    buildOrderLines(
      { "urban-001-oliva": 1, "urban-001-noir": 2, "urban-001-sin-stock": 0 },
      products,
    ),
    [
      { sku: "urban-001-noir", quantity: 2, quote: 189900 },
      { sku: "urban-001-oliva", quantity: 1, quote: 199900 },
    ],
  );
  assert.deepEqual(buildOrderLines({ "urban-001-noir": 11 }, products), []);
  assert.deepEqual(buildOrderLines({ "unknown": 1 }, products), []);
  assert.deepEqual(buildOrderLines({}, products), []);
});

test("buildOrderLines refuses carts above the order line limit", () => {
  const variantes = Array.from({ length: MAX_ORDER_LINES + 1 }, (_, index) => ({
    id: `sku-${String(index).padStart(2, "0")}`,
  }));
  const cart = Object.fromEntries(variantes.map((variant) => [variant.id, 1]));

  assert.equal(buildOrderLines(cart, [product("big", 189900, variantes)]).length, 0);
});

test("normalizeOrderLines rejects duplicates, bad quantities, bad quotes and bad skus", () => {
  const bad = [
    [{ sku: "a", quantity: 1, quote: 100 }, { sku: "a", quantity: 1, quote: 100 }],
    [{ sku: "a", quantity: 0, quote: 100 }],
    [{ sku: "a", quantity: 11, quote: 100 }],
    [{ sku: "a", quantity: 1.5, quote: 100 }],
    [{ sku: "a", quantity: 1, quote: 0 }],
    [{ sku: "a", quantity: 1, quote: 10.5 }],
    [{ sku: "UPPER", quantity: 1, quote: 100 }],
    [{ sku: "sp ace", quantity: 1, quote: 100 }],
    [],
  ];
  for (const value of bad) {
    assert.equal(createPendingOrder(owner, value, () => requestId), null, JSON.stringify(value));
  }
});

test("validateAvailability requires confirmed remote stock and matching quote", () => {
  assert.equal(validateAvailability(lines, { confirmed: false }), "unconfirmed");
  assert.equal(validateAvailability(lines, { confirmed: true, variants: availability() }), null);
  assert.equal(
    validateAvailability(lines, {
      confirmed: true,
      variants: availability({ "urban-001-noir": { disponible: true, stock: 1, quote: 189900 } }),
    }),
    "changed",
  );
  assert.equal(
    validateAvailability(lines, {
      confirmed: true,
      variants: availability({ "urban-001-noir": { disponible: true, stock: 2, quote: 190000 } }),
    }),
    "changed",
  );
  assert.equal(
    validateAvailability(lines, {
      confirmed: true,
      variants: availability({ "urban-001-noir": { disponible: false, stock: 6, quote: 189900 } }),
    }),
    "changed",
  );
  assert.equal(
    validateAvailability(lines, {
      confirmed: true,
      variants: {},
    }),
    "changed",
  );
});

test("a confirmed checkout reserves once and returns the order id", async () => {
  const fake = ports();
  const result = await runCheckout(owner, lines, fake);

  assert.deepEqual(result, { status: "confirmed", orderId, lines });
  assert.equal(fake.calls.checkAvailability, 1);
  assert.equal(fake.calls.writePending.length, 1);
  assert.equal(fake.calls.writePending[0].owner, owner);
  assert.equal(fake.calls.writePending[0].requestId, requestId);
  assert.deepEqual(fake.calls.writePending[0].lines, lines);
  assert.deepEqual(fake.calls.placeOrder, [{ id: requestId, lines }]);
  assert.equal(fake.calls.clearPending, 1);
});

test("a pending request is retried with the same request id without rechecking stock", async () => {
  const pending = pendingFor(owner);
  const fake = ports({ readPending: async () => pending });
  const result = await runCheckout(owner, lines, fake);

  assert.equal(result.status, "confirmed");
  assert.equal(fake.calls.checkAvailability, 0);
  assert.equal(fake.calls.writePending.length, 0);
  assert.equal(fake.calls.placeOrder[0].id, requestId);
  assert.equal(fake.calls.clearPending, 1);
});

test("a pending request for another owner or cart is discarded", async () => {
  for (const pending of [
    pendingFor(otherOwner),
    pendingFor(owner, [{ sku: "urban-001-noir", quantity: 3, quote: 189900 }]),
  ]) {
    const fake = ports({ readPending: async () => pending });
    const result = await runCheckout(owner, lines, fake);

    assert.equal(result.status, "confirmed");
    assert.equal(fake.calls.checkAvailability, 1);
    assert.equal(fake.calls.writePending[0].owner, owner);
    assert.deepEqual(fake.calls.writePending[0].lines, lines);
  }
});

test("tampered pending payloads are rejected by parsing", () => {
  const pending = pendingFor(owner);
  assert.equal(parsePendingOrder(pending)?.requestId, requestId);
  assert.equal(parsePendingOrder(JSON.stringify(pending))?.owner, owner);
  assert.equal(parsePendingOrder({ ...pending, key: "other" }), null);
  assert.equal(parsePendingOrder({ ...pending, requestId: "not-a-uuid" }), null);
  assert.equal(parsePendingOrder({ ...pending, owner: "" }), null);
  assert.equal(parsePendingOrder("{"), null);
  assert.equal(parsePendingOrder(null), null);
  assert.equal(pendingOrderMatches(pending, owner, lines), true);
  assert.equal(pendingOrderMatches(pending, otherOwner, lines), false);
  assert.equal(pending.key, orderKey(owner, lines));
});

test("unconfirmed inventory never writes a pending request or calls the RPC", async () => {
  for (const checkAvailability of [
    async () => ({ confirmed: false }),
    async () => {
      throw new TypeError("offline");
    },
  ]) {
    const fake = ports({ checkAvailability });
    const result = await runCheckout(owner, lines, fake);

    assert.equal(result.status, "inventory-unconfirmed");
    assert.equal(result.message, orderMessages.unconfirmed);
    assert.equal(fake.calls.writePending.length, 0);
    assert.equal(fake.calls.placeOrder.length, 0);
  }
});

test("changed catalogue data blocks checkout before the RPC", async () => {
  const fake = ports({
    checkAvailability: async () => ({
      confirmed: true,
      variants: availability({
        "urban-001-oliva": { disponible: true, stock: 0, quote: 199900 },
      }),
    }),
  });
  const result = await runCheckout(owner, lines, fake);

  assert.deepEqual(result, { status: "changed", message: orderMessages.changed });
  assert.equal(fake.calls.writePending.length, 0);
  assert.equal(fake.calls.placeOrder.length, 0);
});

test("definitive stock, price, auth and validation rejections clear the pending request", async () => {
  const cases = [
    ["P0001", "stock", orderMessages.stock],
    ["P0002", "price", orderMessages.price],
    ["42501", "auth", orderMessages.auth],
    ["22023", "invalid", orderMessages.invalid],
  ];

  for (const [code, reason, message] of cases) {
    const fake = ports({
      placeOrder: async () => ({ data: null, error: { code, message: "rejected" } }),
    });
    const result = await runCheckout(owner, lines, fake);

    assert.deepEqual(result, { status: "rejected", reason, message }, code);
    assert.equal(fake.calls.clearPending, 1, code);
  }
});

test("network or service errors keep the pending request so a retry stays idempotent", async () => {
  const failures = [
    async () => {
      throw new TypeError("fetch failed");
    },
    async () => ({ data: null, error: { code: "XX000", message: "boom" } }),
    async () => ({ data: null, error: null }),
    async () => ({ data: "not-a-uuid", error: null }),
  ];

  for (const placeOrder of failures) {
    const fake = ports({ placeOrder });
    const result = await runCheckout(owner, lines, fake);

    assert.equal(result.status, "uncertain");
    assert.equal(fake.calls.clearPending, 0);
  }
});

test("storage failures never send an order", async () => {
  const readFailure = ports({
    readPending: async () => {
      throw new Error("storage");
    },
  });
  assert.equal((await runCheckout(owner, lines, readFailure)).message, orderMessages.storage);

  const writeFailure = ports({
    writePending: async () => {
      throw new Error("storage");
    },
  });
  const result = await runCheckout(owner, lines, writeFailure);
  assert.equal(result.message, orderMessages.storage);
  assert.equal(writeFailure.calls.placeOrder.length, 0);
});

test("an empty owner or invalid lines never reaches availability or the RPC", async () => {
  const ownerless = ports();
  const ownerResult = await runCheckout("", lines, ownerless);
  assert.deepEqual(ownerResult, {
    status: "rejected",
    reason: "auth",
    message: orderMessages.auth,
  });
  assert.equal(ownerless.calls.readPending, 0);
  assert.equal(ownerless.calls.placeOrder.length, 0);

  const invalid = ports();
  const invalidResult = await runCheckout(
    owner,
    [{ sku: "a", quantity: 0, quote: 1 }],
    invalid,
  );
  assert.deepEqual(invalidResult, {
    status: "rejected",
    reason: "invalid",
    message: orderMessages.invalid,
  });
  assert.equal(invalid.calls.readPending, 0);
  assert.equal(invalid.calls.placeOrder.length, 0);
});

test("remainingCart subtracts reserved quantities and drops empty lines", () => {
  assert.deepEqual(
    remainingCart(
      { "urban-001-noir": 3, "urban-001-oliva": 1, other: 2 },
      [
        { sku: "urban-001-noir", quantity: 2, quote: 189900 },
        { sku: "urban-001-oliva", quantity: 1, quote: 199900 },
      ],
    ),
    { "urban-001-noir": 1, other: 2 },
  );
  assert.deepEqual(
    remainingCart({ "urban-001-noir": 2 }, [
      { sku: "urban-001-noir", quantity: 2, quote: 189900 },
    ]),
    {},
  );
});

test("parseOrder validates the stored snapshot and its arithmetic", () => {
  const order = parseOrder(orderRow());
  assert.ok(order);
  assert.equal(order.id, orderId);
  assert.equal(order.requestId, requestId);
  assert.equal(order.totalCop, 579700);
  assert.equal(order.items.length, 2);

  const invalid = [
    orderRow({ id: "bad" }),
    orderRow({ request_id: "bad" }),
    orderRow({ created_at: "not-a-date" }),
    orderRow({ total_cop: 0 }),
    orderRow({ total_cop: 579701 }),
    orderRow({ items: [] }),
    orderRow({
      items: [
        { sku: "a", name: "A", quantity: 1, unit_price_cop: 100 },
        { sku: "a", name: "A", quantity: 1, unit_price_cop: 100 },
      ],
    }),
    orderRow({ items: [{ sku: "a", name: "", quantity: 1, unit_price_cop: 100 }] }),
    orderRow({ items: [{ sku: "a", name: "A", quantity: 1, unit_price_cop: 0 }] }),
  ];
  for (const value of invalid) {
    assert.equal(parseOrder(value), null, JSON.stringify(value).slice(0, 80));
  }

  assert.deepEqual(parseOrders([orderRow()]), [parseOrder(orderRow())]);
  assert.equal(parseOrders("nope"), null);
  assert.equal(parseOrders([orderRow(), orderRow({ id: "bad" })]), null);
});

test("orders are scoped to the active owner and parsed from the live contract", async () => {
  const listCalls = [];
  const listClient = mockOrdersClient({ data: [orderRow()], error: null }, listCalls);
  const orders = await fetchOrders(listClient, owner, 20);

  assert.equal(orders[0].id, orderId);
  assert.deepEqual(listCalls, [
    ["from", "capverse_orders"],
    ["select", "id, request_id, created_at, total_cop, items"],
    ["eq", "owner", owner],
    ["order", "created_at", { ascending: false }],
    ["limit", 20],
  ]);

  const detailCalls = [];
  const detailClient = mockOrdersClient({ data: orderRow(), error: null }, detailCalls);
  const order = await fetchOrder(detailClient, owner, orderId);
  assert.equal(order?.id, orderId);
  assert.deepEqual(detailCalls, [
    ["from", "capverse_orders"],
    ["select", "id, request_id, created_at, total_cop, items"],
    ["eq", "owner", owner],
    ["eq", "id", orderId],
    ["maybeSingle"],
  ]);

  assert.equal(await fetchOrder(detailClient, owner, undefined), null);
  assert.equal(await fetchOrder(detailClient, owner, "bad"), null);
  await assert.rejects(() => fetchOrder(detailClient, "", orderId), /owner/);
});

test("order list and detail failures are explicit about contract, offline and service errors", async () => {
  const contractCalls = [];
  let contractError;
  try {
    await fetchOrders(
      mockOrdersClient({ data: [{ ...orderRow(), total_cop: 1 }], error: null }, contractCalls),
      owner,
    );
  } catch (error) {
    contractError = error;
  }

  assert.ok(contractError);
  assert.equal(ordersErrorMessage(contractError, "list"), orderMessages.contract);

  const offline = new TypeError("fetch failed");
  assert.equal(ordersErrorMessage(offline, "detail"), orderMessages.offline);
  assert.equal(ordersErrorMessage({ status: 0 }, "list"), orderMessages.offline);
  assert.equal(ordersErrorMessage({ status: 500, code: "XX000" }, "list"), orderMessages.listError);
  assert.equal(
    ordersErrorMessage({ status: 500, code: "XX000" }, "detail"),
    orderMessages.detailError,
  );
});

test("error classification distinguishes definitive rejections from retryable ones", () => {
  assert.deepEqual(classifyOrderError({ code: "P0001" }), {
    definitive: true,
    reason: "stock",
    message: orderMessages.stock,
  });
  assert.deepEqual(classifyOrderError({ code: "P0002" }), {
    definitive: true,
    reason: "price",
    message: orderMessages.price,
  });
  assert.deepEqual(classifyOrderError({ code: "42501" }), {
    definitive: true,
    reason: "auth",
    message: orderMessages.auth,
  });
  assert.deepEqual(classifyOrderError({ code: "22023" }), {
    definitive: true,
    reason: "invalid",
    message: orderMessages.invalid,
  });
  assert.deepEqual(classifyOrderError(new TypeError("offline")), {
    definitive: false,
    reason: "unknown",
    message: orderMessages.uncertain,
  });
});

test("account isolation guards session readiness and ownership", () => {
  assert.equal(canApplyOrders(owner, true, owner), true);
  assert.equal(canApplyOrders(owner, false, owner), false);
  assert.equal(canApplyOrders(owner, true, otherOwner), false);
  assert.equal(canApplyOrders("", true, ""), false);
  assert.equal(canApplyOrders(owner, true, null), false);
});

test("order references stay short and uppercase", () => {
  assert.equal(orderReference(orderId), "33333333");
  assert.equal(orderReference("abc"), "ABC");
});
