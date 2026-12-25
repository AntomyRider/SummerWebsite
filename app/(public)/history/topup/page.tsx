import { HistoryPaymentsTable } from "@/components/public/history/payments-table";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "ประวัติการเติมเงิน",
  description: "ตรวจสอบรายการเติมเงิน TrueMoney Wallet และธนาคารทั้งหมดของคุณ",
  noIndex: true,
});

export default function TopupHistoryPage() {
  return (
    <section className="space-y-5 pb-10">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-neutral-100">
          ประวัติการเติมเงิน
        </h1>
        <p className="text-xs text-neutral-400">
          ตรวจสอบรายการเติมเงิน TrueMoney Wallet และธนาคารทั้งหมดของคุณ
        </p>
      </header>
      <HistoryPaymentsTable />
    </section>
  );
}
