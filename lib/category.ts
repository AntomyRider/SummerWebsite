export type CategoryDTO = {
  id: string;
  name: string;
  image: string | null;
  isActive: boolean;
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

export type CategoryPayload = {
  name: string;
  image?: string | null;
  isActive?: boolean;
};

export type CategoryUpdatePayload = {
  name?: string;
  image?: string | null;
  isActive?: boolean;
};

type CategoryRecord = {
  id: string;
  name: string;
  image: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    products: number;
  };
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_CATEGORY_NAME_LENGTH = 100;
export const MAX_CATEGORY_IMAGE_LENGTH = 2048;

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id);
}

export function serializeCategory(category: CategoryRecord): CategoryDTO {
  return {
    id: category.id,
    name: category.name,
    image: category.image,
    isActive: category.isActive,
    productCount: category._count?.products ?? 0,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function validateImageValue(
  raw: unknown
): ValidationResult<string | null> {
  if (raw === null) {
    return { ok: true, data: null };
  }
  if (typeof raw !== "string") {
    return { ok: false, error: "Image must be a string or null." };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, data: null };
  }
  if (trimmed.length > MAX_CATEGORY_IMAGE_LENGTH) {
    return {
      ok: false,
      error: `Image URL must be at most ${MAX_CATEGORY_IMAGE_LENGTH} characters.`,
    };
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { ok: true, data: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return { ok: true, data: trimmed };
    }
  } catch {
    // Fall through to error return
  }

  return {
    ok: false,
    error: "Image must be a valid http/https URL or relative path starting with '/'.",
  };
}

export function validateCategoryInput(
  body: unknown,
  mode: "create"
): ValidationResult<{ name: string; image: string | null; isActive: boolean }>;
export function validateCategoryInput(
  body: unknown,
  mode: "update"
): ValidationResult<{ name?: string; image?: string | null; isActive?: boolean }>;
export function validateCategoryInput(
  body: unknown,
  mode: "create" | "update"
): ValidationResult<{ name?: string; image?: string | null; isActive?: boolean }> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  const data: { name?: string; image?: string | null; isActive?: boolean } = {};

  if (mode === "create" || Object.prototype.hasOwnProperty.call(record, "name")) {
    if (typeof record.name !== "string") {
      return { ok: false, error: "Category name is required." };
    }
    const name = record.name.trim();
    if (!name) {
      return { ok: false, error: "Category name cannot be empty." };
    }
    if (name.length > MAX_CATEGORY_NAME_LENGTH) {
      return {
        ok: false,
        error: `Category name must be at most ${MAX_CATEGORY_NAME_LENGTH} characters.`,
      };
    }
    data.name = name;
  }

  if (Object.prototype.hasOwnProperty.call(record, "image")) {
    const imageCheck = validateImageValue(record.image);
    if (!imageCheck.ok) {
      return imageCheck;
    }
    data.image = imageCheck.data;
  } else if (mode === "create") {
    data.image = null;
  }

  if (Object.prototype.hasOwnProperty.call(record, "isActive")) {
    if (typeof record.isActive !== "boolean") {
      return { ok: false, error: "isActive must be a boolean." };
    }
    data.isActive = record.isActive;
  } else if (mode === "create") {
    data.isActive = true;
  }

  if (mode === "update" && Object.keys(data).length === 0) {
    return {
      ok: false,
      error: "At least one field ('name', 'image', or 'isActive') must be provided.",
    };
  }

  return { ok: true, data };
}

export function getPrismaErrorCode(error: unknown): string | null {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    return (error as { code: string }).code;
  }
  return null;
}
