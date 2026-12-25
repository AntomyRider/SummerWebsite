"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import axios from "axios";
import {
  ArrowLeft,
  ImageOff,
  Minus,
  Plus,
  ShoppingCart,
} from "lucide-react";
import { Count } from "@/components/animations/count";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DiscordIcon } from "@/components/ui/discordIcon";
import { LoadErrorState } from "@/components/ui/errorPopup";
import { Tooltip } from "@/components/ui/toolTips";
import { formatCurrencyTH, getErrorMessage } from "@/lib/initial";
import type { PublicProductDTO } from "@/lib/product";
import { useOrderStore } from "@/stores/orderStore";
import { toast } from "@/stores/toastStore";

export function ProductDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const productId = params?.id;

  const { checkout, mutating: checkingOut } = useOrderStore();

  const [product, setProduct] = useState<PublicProductDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [quantityInput, setQuantityInput] = useState("1");
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const checkSession = async () => {
      try {
        const res = await fetch("/api/v1/public/auth/me", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          setAuthenticated(false);
          return;
        }
        const data = (await res.json()) as { authenticated?: boolean };
        setAuthenticated(Boolean(data.authenticated));
      } catch {
        if (!controller.signal.aborted) {
          setAuthenticated(false);
        }
      }
    };

    void checkSession();
    return () => controller.abort();
  }, []);

  const loadProduct = useCallback(async (signal?: AbortSignal) => {
    if (!productId) return;
    setLoading(true);
    setError(null);

    try {
      const res = await axios.get<{ product: PublicProductDTO }>(
        `/api/v1/public/products/${productId}`,
        { signal }
      );
      setProduct(res.data.product);
      setQuantityInput((prev) => {
        const max = res.data.product.stockCount;
        if (max <= 0) return "0";
        const parsed = Number.parseInt(prev, 10);
        if (!Number.isFinite(parsed) || parsed < 1) return "1";
        return String(Math.min(parsed, max));
      });
    } catch (err) {
      if (axios.isCancel(err) || signal?.aborted) return;
      setProduct(null);
      setError(getErrorMessage(err, "ไม่พบข้อมูลสินค้า"));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [productId]);

  useEffect(() => {
    if (!productId) return;
    const controller = new AbortController();

    const fetchInitial = async () => {
      try {
        const res = await axios.get<{ product: PublicProductDTO }>(
          `/api/v1/public/products/${productId}`,
          { signal: controller.signal }
        );
        setProduct(res.data.product);
        setError(null);
        setQuantityInput(res.data.product.stockCount > 0 ? "1" : "0");
      } catch (err) {
        if (axios.isCancel(err) || controller.signal.aborted) return;
        setProduct(null);
        setError(getErrorMessage(err, "ไม่พบข้อมูลสินค้า"));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchInitial();
    return () => controller.abort();
  }, [productId]);

  const maxStock = product?.stockCount ?? 0;
  const outOfStock = !product || !product.inStock || maxStock <= 0;

  const parsedQty = Number.parseInt(quantityInput, 10);
  const clampedQty = outOfStock
    ? 0
    : Number.isFinite(parsedQty) && parsedQty >= 1
      ? Math.min(parsedQty, maxStock)
      : 1;

  const unitPrice = product ? Number(product.price) : 0;
  const totalPrice = unitPrice * clampedQty;

  const handleDecrement = () => {
    if (outOfStock) return;
    setQuantityInput(String(Math.max(1, clampedQty - 1)));
    setCheckoutError(null);
  };

  const handleIncrement = () => {
    if (outOfStock) return;
    setQuantityInput(String(Math.min(maxStock, clampedQty + 1)));
    setCheckoutError(null);
  };

  const handleQuantityChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setCheckoutError(null);
    if (!digitsOnly) {
      setQuantityInput("");
      return;
    }
    const num = Number.parseInt(digitsOnly, 10);
    if (!Number.isFinite(num)) return;
    setQuantityInput(String(Math.min(maxStock, Math.max(0, num))));
  };

  const handleQuantityBlur = () => {
    if (outOfStock) {
      setQuantityInput("0");
      return;
    }
    setQuantityInput(String(clampedQty));
  };

  const handleCheckout = async () => {
    if (!product || outOfStock || checkingOut) return;
    const qty = clampedQty;
    if (qty < 1 || qty > product.stockCount) {
      setCheckoutError("จำนวนสินค้าไม่ถูกต้อง");
      return;
    }

    setQuantityInput(String(qty));
    setCheckoutError(null);

    try {
      const result = await checkout({
        items: [{ productId: product.id, quantity: qty }],
      });
      window.dispatchEvent(
        new CustomEvent("balance:updated", {
          detail: { balance: result.balance },
        })
      );
      toast.success(
        "สั่งซื้อสำเร็จ",
        `${product.name} (x${qty})`
      );
      router.push("/history");
    } catch (err) {
      const msg = getErrorMessage(err, "สั่งซื้อสินค้าไม่สำเร็จ");
      if (msg === "Unauthorized") {
        setAuthenticated(false);
        setCheckoutError("กรุณาเข้าสู่ระบบก่อนสั่งซื้อ");
        return;
      }
      setCheckoutError(msg);
      toast.error("สั่งซื้อไม่สำเร็จ", msg);
    }
  };

  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label="กำลังโหลดข้อมูลสินค้า"
        className="space-y-5 pb-10"
      >
        <div className="h-7 w-32 animate-pulse rounded-full bg-neutral-900" />
        <div className="grid grid-cols-1 gap-6 rounded-3xl border border-neutral-800 bg-neutral-950 p-4 sm:p-6 md:grid-cols-2">
          <div className="aspect-square w-full animate-pulse rounded-2xl bg-neutral-900" />
          <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 sm:p-5">
            <div className="h-8 w-2/3 animate-pulse rounded bg-neutral-800" />
            <div className="h-6 w-28 animate-pulse rounded bg-neutral-800" />
            <div className="h-24 w-full animate-pulse rounded-2xl bg-neutral-800" />
            <div className="mt-auto space-y-3">
              <div className="h-9 w-40 animate-pulse rounded-full bg-neutral-800" />
              <div className="h-9 w-full animate-pulse rounded-full bg-neutral-800" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className="space-y-5 pb-10">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1 rounded-full border border-neutral-800 bg-neutral-800 px-4 py-1.5 text-xs text-white transition-colors hover:border-neutral-700 hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
        >
          <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
          <span>กลับหน้าร้านค้า</span>
        </Link>

        <LoadErrorState
          error={error ?? "ไม่พบสินค้า"}
          source="รายละเอียดสินค้า"
          onRetry={() => void loadProduct()}
          retrying={loading}
        />
      </section>
    );
  }

  return (
    <section className="space-y-5 pb-10">
      <Link
        href={`/shop?category=${product.categoryId}`}
        className="inline-flex items-center gap-1 rounded-full border border-neutral-800 bg-neutral-800 px-4 py-1.5 text-xs text-white transition-colors hover:border-neutral-700 hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
      >
        <ArrowLeft className="size-3.5 shrink-0" aria-hidden="true" />
        <span>กลับไป {product.category.name}</span>
      </Link>

      <article className="grid grid-cols-1 gap-6 rounded-3xl border border-neutral-800 bg-neutral-950 p-4 sm:p-6 md:grid-cols-2 md:gap-8">
        {/* Left: Square Image */}
        {product.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image}
            alt={product.name}
            className="aspect-square w-full rounded-2xl border border-neutral-800 bg-neutral-900 object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex aspect-square w-full items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 text-neutral-500"
          >
            <ImageOff className="size-12" />
          </div>
        )}

        {/* Right: Info & Checkout */}
        <div className="flex min-w-0 flex-col gap-5 rounded-2xl border border-neutral-800 bg-neutral-900/70 p-4 sm:p-5">
          <div className="min-w-0 space-y-2.5">
            <h1 className="truncate text-2xl font-semibold text-neutral-100">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-semibold tabular-nums text-orange-400">
                {formatCurrencyTH(product.price)}
              </p>
              <Badge variant={outOfStock ? "danger" : "success"}>
                {outOfStock ? "สินค้าหมด" : `คงเหลือ x${product.stockCount}`}
              </Badge>
            </div>
          </div>

          <div className="min-w-0 border-t border-neutral-800 pt-4">
            <p className="whitespace-pre-line wrap-anywhere text-sm leading-relaxed text-neutral-300">
              {product.description || (
                <span className="text-neutral-500">ไม่มีรายละเอียดสินค้า</span>
              )}
            </p>
          </div>

          <div className="mt-auto space-y-4 border-t border-neutral-800 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor="product-quantity-input"
                className="text-xs font-medium text-neutral-300"
              >
                จำนวน
              </label>

              <div className="flex items-center gap-2">
                <Tooltip
                  content="ลดจำนวน"
                  disabled={outOfStock || clampedQty <= 1 || checkingOut}
                >
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="ลดจำนวน"
                    disabled={outOfStock || clampedQty <= 1 || checkingOut}
                    onClick={handleDecrement}
                  >
                    <Minus className="size-3.5" aria-hidden="true" />
                  </Button>
                </Tooltip>

                <input
                  id="product-quantity-input"
                  type="text"
                  inputMode="numeric"
                  aria-label="จำนวนสินค้า"
                  value={quantityInput}
                  disabled={outOfStock || checkingOut}
                  onChange={(e) => handleQuantityChange(e.target.value)}
                  onBlur={handleQuantityBlur}
                  className="h-7 w-16 rounded-full border border-neutral-800 bg-neutral-950 px-3 text-center text-xs tabular-nums text-neutral-100 transition-colors focus:border-neutral-400 focus:ring-1 focus:ring-neutral-400/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />

                <Tooltip
                  content="เพิ่มจำนวน"
                  disabled={outOfStock || clampedQty >= maxStock || checkingOut}
                >
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="เพิ่มจำนวน"
                    disabled={outOfStock || clampedQty >= maxStock || checkingOut}
                    onClick={handleIncrement}
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                  </Button>
                </Tooltip>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-400">ยอดรวม</span>
              <span className="font-semibold tabular-nums text-neutral-100">
                <Count
                  value={totalPrice}
                  format={formatCurrencyTH}
                  duration={280}
                  fromZeroOnMount={false}
                />
              </span>
            </div>

            {authenticated === false ? (
              <Link
                href={`/api/v1/public/auth/discord?next=${encodeURIComponent(
                  productId ? `/product/${productId}` : "/shop"
                )}`}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5865F2] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#4752C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-300"
              >
                <DiscordIcon className="size-3.5" />
                <span>ลงชื่อเข้าใช้งาน</span>
              </Link>
            ) : (
              <Button
                variant="primary"
                size="md"
                disabled={outOfStock || clampedQty < 1 || authenticated === null}
                loading={checkingOut || authenticated === null}
                onClick={() => void handleCheckout()}
                className="w-full"
              >
                {!checkingOut && authenticated !== null && (
                  <ShoppingCart className="size-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {authenticated === null
                    ? "กำลังตรวจสอบ..."
                    : outOfStock
                      ? "สินค้าหมด"
                      : "ชำระเงิน"}
                </span>
              </Button>
            )}

            {checkoutError && (
              <p
                role="alert"
                className="text-center text-[10px] leading-tight text-red-400"
              >
                {checkoutError}
              </p>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}

export default ProductDetail;
