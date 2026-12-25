import { isValidUuid } from "@/lib/category";

export const ORDER_STATUSES = [
  "PENDING",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItemDTO = {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  unitPrice: string;
  quantity: number;
  deliveredData: string | null;
  createdAt: string;
};

export type OrderUserSummary = {
  id: string;
  username: string;
  discordId: string;
  avatar: string | null;
};

export type OrderDTO = {
  id: string;
  shortId: string;
  userId: string;
  totalPrice: string;
  status: OrderStatus;
  items: OrderItemDTO[];
  createdAt: string;
  updatedAt: string;
};

export type AdminOrderDTO = OrderDTO & {
  user: OrderUserSummary;
};

export type CheckoutItemInput = {
  productId: string;
  quantity: number;
};

export type CheckoutPayload = {
  items: CheckoutItemInput[];
};

type DecimalLike = {
  toFixed: (fractionDigits?: number) => string;
};

type OrderItemRecord = {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  unitPrice: DecimalLike;
  quantity: number;
  deliveredData: string | null;
  createdAt: Date;
};

type OrderRecord = {
  id: string;
  userId: string;
  totalPrice: DecimalLike;
  status: OrderStatus;
  items: OrderItemRecord[];
  createdAt: Date;
  updatedAt: Date;
};

type AdminOrderRecord = OrderRecord & {
  user: OrderUserSummary;
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const MAX_CHECKOUT_ITEMS = 50;
export const MAX_ITEM_QUANTITY = 100;

/** Display helper for UUID order IDs (e.g. "a1b2c3d4-..." -> "#A1B2C3D4"). */
export function formatShortOrderId(id: string): string {
  return `#${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Converts a Decimal-like string (e.g. "199.50") into integer satang to avoid float errors. */
export function toSatang(decimalString: string): bigint {
  const normalized = decimalString.trim();
  const [wholePart = "0", fracPart = ""] = normalized.split(".");
  const paddedFrac = `${fracPart}00`.slice(0, 2);
  return BigInt(wholePart) * BigInt(100) + BigInt(paddedFrac);
}

export function fromSatang(satang: bigint): string {
  const sign = satang < BigInt(0) ? "-" : "";
  const abs = satang < BigInt(0) ? -satang : satang;
  const whole = abs / BigInt(100);
  const frac = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${sign}${whole.toString()}.${frac}`;
}

export function serializeOrderItem(item: OrderItemRecord): OrderItemDTO {
  return {
    id: item.id,
    orderId: item.orderId,
    productId: item.productId,
    productName: item.productName,
    unitPrice: item.unitPrice.toFixed(2),
    quantity: item.quantity,
    deliveredData: item.deliveredData,
    createdAt: item.createdAt.toISOString(),
  };
}

export function serializeOrder(order: OrderRecord): OrderDTO {
  return {
    id: order.id,
    shortId: formatShortOrderId(order.id),
    userId: order.userId,
    totalPrice: order.totalPrice.toFixed(2),
    status: order.status,
    items: order.items.map(serializeOrderItem),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

export function serializeAdminOrder(order: AdminOrderRecord): AdminOrderDTO {
  return {
    ...serializeOrder(order),
    user: order.user,
  };
}

export function validateCheckoutInput(
  body: unknown
): ValidationResult<{ items: CheckoutItemInput[] }> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  if (!Array.isArray(record.items) || record.items.length === 0) {
    return { ok: false, error: "Order items must be a non-empty array." };
  }

  if (record.items.length > MAX_CHECKOUT_ITEMS) {
    return {
      ok: false,
      error: `Cannot order more than ${MAX_CHECKOUT_ITEMS} line items at once.`,
    };
  }

  const merged = new Map<string, number>();

  for (const entry of record.items) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return { ok: false, error: "Each item must be an object." };
    }
    const item = entry as Record<string, unknown>;
    if (typeof item.productId !== "string" || !isValidUuid(item.productId)) {
      return { ok: false, error: "Each item must have a valid productId (UUID)." };
    }
    if (
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_ITEM_QUANTITY
    ) {
      return {
        ok: false,
        error: `Quantity must be an integer between 1 and ${MAX_ITEM_QUANTITY}.`,
      };
    }

    const nextQty = (merged.get(item.productId) ?? 0) + item.quantity;
    if (nextQty > MAX_ITEM_QUANTITY) {
      return {
        ok: false,
        error: `Total quantity per product cannot exceed ${MAX_ITEM_QUANTITY}.`,
      };
    }
    merged.set(item.productId, nextQty);
  }

  const items: CheckoutItemInput[] = Array.from(merged.entries()).map(
    ([productId, quantity]) => ({ productId, quantity })
  );

  return { ok: true, data: { items } };
}

export function validateOrderStatusInput(
  body: unknown
): ValidationResult<{ status: OrderStatus }> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  if (typeof record.status !== "string" || !isOrderStatus(record.status)) {
    return {
      ok: false,
      error: `Status must be one of: ${ORDER_STATUSES.join(", ")}.`,
    };
  }

  return { ok: true, data: { status: record.status } };
}
