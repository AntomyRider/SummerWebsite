import { ServerStorageOverview } from "@/components/private/server/storage";

export default function PrivateServerPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <ServerStorageOverview />
    </main>
  );
}
