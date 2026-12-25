export const USER_ROLES = ["USER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type AdminUserDTO = {
  id: string;
  discordId: string;
  username: string;
  email: string | null;
  avatar: string | null;
  balance: string;
  role: UserRole;
  orderCount: number;
  createdAt: string;
  updatedAt: string;
};

export type UserUpdatePayload = {
  balance?: number | string;
  role?: UserRole;
};

type DecimalLike = {
  toFixed: (fractionDigits?: number) => string;
};

type UserRecord = {
  id: string;
  discordId: string;
  username: string;
  email: string | null;
  avatar: string | null;
  balance: DecimalLike;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    orders: number;
  };
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const MAX_USER_BALANCE = 99999999.99;

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}

export function serializeAdminUser(user: UserRecord): AdminUserDTO {
  return {
    id: user.id,
    discordId: user.discordId,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    balance: user.balance.toFixed(2),
    role: user.role,
    orderCount: user._count?.orders ?? 0,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function validateUserUpdateInput(
  body: unknown
): ValidationResult<{ balance?: string; role?: UserRole }> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  const data: { balance?: string; role?: UserRole } = {};

  if (Object.prototype.hasOwnProperty.call(record, "balance")) {
    const raw = record.balance;
    if (typeof raw !== "number" && typeof raw !== "string") {
      return { ok: false, error: "Balance must be a number or numeric string." };
    }
    const text = typeof raw === "string" ? raw.trim() : String(raw);
    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
      return {
        ok: false,
        error: "Balance must be a non-negative number with at most 2 decimal places.",
      };
    }
    const num = Number(text);
    if (!Number.isFinite(num) || num < 0 || num > MAX_USER_BALANCE) {
      return {
        ok: false,
        error: `Balance must be between 0 and ${MAX_USER_BALANCE}.`,
      };
    }
    data.balance = num.toFixed(2);
  }

  if (Object.prototype.hasOwnProperty.call(record, "role")) {
    if (typeof record.role !== "string" || !isUserRole(record.role)) {
      return { ok: false, error: "Role must be 'USER' or 'ADMIN'." };
    }
    data.role = record.role;
  }

  if (Object.keys(data).length === 0) {
    return {
      ok: false,
      error: "At least one field ('balance' or 'role') must be provided.",
    };
  }

  return { ok: true, data };
}
