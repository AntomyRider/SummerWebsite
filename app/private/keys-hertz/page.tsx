import { LicenseKeysTable } from "@/components/private/keys/table";

export default function ProgramKeysPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <LicenseKeysTable type="PROGRAM" />
    </main>
  );
}
