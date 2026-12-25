import { isValidUuid, validateImageValue } from "@/lib/category";

export type ProductCategorySummary = {
  id: string;
  name: string;
  isActive: boolean;
};

export type PublicProductDTO = {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  price: string;
  stockCount: number;
  inStock: boolean;
  isActive: boolean;
  categoryId: string;
  category: ProductCategorySummary;
  createdAt: string;
  updatedAt: string;
};

export type PrivateProductDTO = PublicProductDTO & {
  stock: string | null;
};

export type ProductPayload = {
  name: string;
  description?: string | null;
  image?: string | null;
  price: number | string;
  stock?: string | null;
  categoryId: string;
  isActive?: boolean;
};

export type ProductUpdatePayload = Partial<ProductPayload>;

type DecimalLike = {
  toFixed: (fractionDigits?: number) => string;
};

type ProductRecord = {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  price: DecimalLike;
  stock: string | null;
  isActive: boolean;
  categoryId: string;
  category: ProductCategorySummary;
  createdAt: Date;
  updatedAt: Date;
};

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const MAX_PRODUCT_NAME_LENGTH = 120;
export const MAX_PRODUCT_DESCRIPTION_LENGTH = 2000;
export const MAX_PRODUCT_STOCK_LENGTH = 50000;
export const MAX_PRODUCT_PRICE = 99999999.99;

export function countStockLines(stock: string | null | undefined): number {
  if (!stock) return 0;
  return stock
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0).length;
}

export function serializePublicProduct(product: ProductRecord): PublicProductDTO {
  const stockCount = countStockLines(product.stock);
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    image: product.image,
    price: product.price.toFixed(2),
    stockCount,
    inStock: stockCount > 0,
    isActive: product.isActive,
    categoryId: product.categoryId,
    category: product.category,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function serializePrivateProduct(
  product: ProductRecord
): PrivateProductDTO {
  return {
    ...serializePublicProduct(product),
    stock: product.stock,
  };
}

function validatePriceValue(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "number" && typeof raw !== "string") {
    return { ok: false, error: "Price must be a number or numeric string." };
  }

  const rawText = typeof raw === "string" ? raw.trim() : String(raw);
  if (!rawText) {
    return { ok: false, error: "Price is required." };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(rawText)) {
    return {
      ok: false,
      error: "Price must be a non-negative number with at most 2 decimal places.",
    };
  }

  const num = Number(rawText);
  if (!Number.isFinite(num) || num < 0 || num > MAX_PRODUCT_PRICE) {
    return {
      ok: false,
      error: `Price must be between 0 and ${MAX_PRODUCT_PRICE}.`,
    };
  }

  return { ok: true, data: num.toFixed(2) };
}

type ValidatedProductCreate = {
  name: string;
  description: string | null;
  image: string | null;
  price: string;
  stock: string | null;
  categoryId: string;
  isActive: boolean;
};

type ValidatedProductUpdate = Partial<ValidatedProductCreate>;

export function validateProductInput(
  body: unknown,
  mode: "create"
): ValidationResult<ValidatedProductCreate>;
export function validateProductInput(
  body: unknown,
  mode: "update"
): ValidationResult<ValidatedProductUpdate>;
export function validateProductInput(
  body: unknown,
  mode: "create" | "update"
): ValidationResult<ValidatedProductUpdate> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = body as Record<string, unknown>;
  const data: ValidatedProductUpdate = {};

  if (mode === "create" || Object.prototype.hasOwnProperty.call(record, "name")) {
    if (typeof record.name !== "string") {
      return { ok: false, error: "Product name is required." };
    }
    const name = record.name.trim();
    if (!name) {
      return { ok: false, error: "Product name cannot be empty." };
    }
    if (name.length > MAX_PRODUCT_NAME_LENGTH) {
      return {
        ok: false,
        error: `Product name must be at most ${MAX_PRODUCT_NAME_LENGTH} characters.`,
      };
    }
    data.name = name;
  }

  if (Object.prototype.hasOwnProperty.call(record, "description")) {
    if (record.description === null) {
      data.description = null;
    } else if (typeof record.description !== "string") {
      return { ok: false, error: "Description must be a string or null." };
    } else {
      const desc = record.description.trim();
      if (desc.length > MAX_PRODUCT_DESCRIPTION_LENGTH) {
        return {
          ok: false,
          error: `Description must be at most ${MAX_PRODUCT_DESCRIPTION_LENGTH} characters.`,
        };
      }
      data.description = desc || null;
    }
  } else if (mode === "create") {
    data.description = null;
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

  if (mode === "create" || Object.prototype.hasOwnProperty.call(record, "price")) {
    const priceCheck = validatePriceValue(record.price);
    if (!priceCheck.ok) {
      return priceCheck;
    }
    data.price = priceCheck.data;
  }

  if (Object.prototype.hasOwnProperty.call(record, "stock")) {
    if (record.stock === null) {
      data.stock = null;
    } else if (typeof record.stock !== "string") {
      return { ok: false, error: "Stock must be a string or null." };
    } else {
      if (record.stock.length > MAX_PRODUCT_STOCK_LENGTH) {
        return {
          ok: false,
          error: `Stock must be at most ${MAX_PRODUCT_STOCK_LENGTH} characters.`,
        };
      }
      const normalized = record.stock
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
        .join("\n");
      data.stock = normalized || null;
    }
  } else if (mode === "create") {
    data.stock = null;
  }

  if (
    mode === "create" ||
    Object.prototype.hasOwnProperty.call(record, "categoryId")
  ) {
    if (typeof record.categoryId !== "string" || !isValidUuid(record.categoryId)) {
      return { ok: false, error: "Valid categoryId (UUID) is required." };
    }
    data.categoryId = record.categoryId;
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
      error:
        "At least one field ('name', 'description', 'image', 'price', 'stock', 'categoryId', or 'isActive') must be provided.",
    };
  }

  return { ok: true, data };
}
