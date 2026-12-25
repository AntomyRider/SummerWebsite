import { TopupContainer } from "@/components/public/topup/container";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "เติมเงิน",
  description: "เติมเงินเข้าสู่บัญชี Summer Hub ผ่าน TrueMoney Wallet และโอนธนาคาร",
  path: "/topup",
});

export default function TopupPage() {
  return (
    <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center space-y-5 py-8">
      <header className="space-y-1 text-center">
        <h1 className="text-xl font-semibold text-neutral-100">เติมเงิน</h1>
        <p className="text-xs text-neutral-400">
          เลือกช่องทางการเติมเงินเข้าสู่บัญชีของคุณ
        </p>
      </header>
      <TopupContainer />
    </section>
  );
}
