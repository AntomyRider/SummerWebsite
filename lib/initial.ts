"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "@/stores/toastStore";

const THAI_DATE_FORMATTER = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const THAI_CURRENCY_FORMATTER = new Intl.NumberFormat("th-TH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function getErrorMessage(
  error: unknown,
  fallback = "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง"
): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  return fallback;
}

export function formatDateTH(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return THAI_DATE_FORMATTER.format(date);
}

export function formatCurrencyTH(value: string | number): string {
  const num = Number(value);
  if (Number.isNaN(num)) return "฿0.00";
  return `฿${THAI_CURRENCY_FORMATTER.format(num)}`;
}

/** Returns custom Discord avatar URL, or Discord's official default avatar URL from snowflake ID. */
export function getDiscordAvatarUrl(
  discordId: string,
  avatar: string | null | undefined
): string {
  if (avatar && avatar.trim()) {
    return avatar;
  }
  try {
    const index = Number((BigInt(discordId) >> BigInt(22)) % BigInt(6));
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  } catch {
    return "https://cdn.discordapp.com/embed/avatars/0.png";
  }
}

/**
 * Reusable form state hook: values, error, field setters, input handlers, reset, submit wrapper.
 */
export function useFormState<T extends Record<string, unknown>>(
  initialValues: T
) {
  const [values, setValues] = useState<T>(initialValues);
  const [error, setError] = useState<string | null>(null);

  const setField = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleChange = useCallback(
    <K extends keyof T>(key: K) =>
      (
        e: ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >
      ) => {
        const target = e.target;
        const nextValue =
          target instanceof HTMLInputElement && target.type === "checkbox"
            ? target.checked
            : target.value;
        setValues((prev) => ({ ...prev, [key]: nextValue as T[K] }));
      },
    []
  );

  const handleValue = useCallback(
    <K extends keyof T>(key: K) =>
      (value: T[K]) => {
        setValues((prev) => ({ ...prev, [key]: value }));
      },
    []
  );

  const reset = useCallback(
    (nextValues?: T) => {
      setValues(nextValues ?? initialValues);
      setError(null);
    },
    [initialValues]
  );

  const handleSubmit = useCallback(
    (
      onSubmit: (current: T) => Promise<void> | void,
      fallbackError = "บันทึกข้อมูลไม่สำเร็จ"
    ) =>
      async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        try {
          await onSubmit(values);
        } catch (err) {
          const msg = getErrorMessage(err, fallbackError);
          setError(msg);
          toast.error(fallbackError, msg);
        }
      },
    [values]
  );

  return {
    values,
    setValues,
    error,
    setError,
    setField,
    handleChange,
    handleValue,
    reset,
    handleSubmit,
  };
}

/**
 * Reusable modal state hook with auto-incrementing `key` so child forms reset cleanly on reopen.
 */
export function useModalState<T = null>() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<T | null>(null);
  const [key, setKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const openModal = useCallback((item: T | null = null) => {
    setData(item);
    setError(null);
    setKey((k) => k + 1);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
    setData(null);
    setError(null);
  }, []);

  return {
    open,
    data,
    key,
    error,
    setError,
    openModal,
    closeModal,
  };
}

export type UseTableQueryOptions = {
  defaultStatus?: string;
  debounceMs?: number;
};

/**
 * Reusable table toolbar state: search (with debounce), status filter (`all` | `true` | `false`), reset.
 */
export function useTableQuery(options?: UseTableQueryOptions) {
  const defaultStatus = options?.defaultStatus ?? "all";
  const debounceMs = options?.debounceMs ?? 250;

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState(defaultStatus);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [search, debounceMs]);

  const isActive =
    status === "true" ? true : status === "false" ? false : undefined;

  const reset = useCallback(() => {
    setSearch("");
    setDebouncedSearch("");
    setStatus(defaultStatus);
  }, [defaultStatus]);

  return {
    search,
    setSearch,
    debouncedSearch,
    status,
    setStatus,
    isActive,
    reset,
  };
}
