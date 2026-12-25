import { HistoryOrdersTable } from "@/components/public/history/orders-table";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "ประวัติการสั่งซื้อ",
  description: "ตรวจสอบคำสั่งซื้อและคัดลอกข้อมูลสินค้าที่ได้รับย้อนหลัง",
  noIndex: true,
});

export default function HistoryPage() {
  return (
    <section className="space-y-5 pb-10">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-neutral-100">
          ประวัติการสั่งซื้อ
        </h1>
        <p className="text-xs text-neutral-400">
          ตรวจสอบคำสั่งซื้อและคัดลอกข้อมูลสินค้าที่ได้รับย้อนหลัง
        </p>
      </header>
      <HistoryOrdersTable />
    </section>
  );
}
