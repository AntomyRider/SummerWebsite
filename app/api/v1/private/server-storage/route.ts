import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type {
  DbTableSizeDTO,
  DiskStorageDTO,
  ServerStorageDTO,
} from "@/lib/serverStorage";

type DbSizeRow = {
  bytes: string;
};

type TableSizeRow = {
  table_name: string;
  total_bytes: string;
  table_bytes: string;
  index_bytes: string;
  row_count: string;
};

async function readDiskStorage(): Promise<DiskStorageDTO | null> {
  try {
    const targetPath = path.resolve(/*turbopackIgnore: true*/ process.cwd());
    const stat = await fs.statfs(targetPath);
    const totalBytes = Number(stat.bsize) * Number(stat.blocks);
    const freeBytes = Number(stat.bsize) * Number(stat.bavail);
    const usedBytes = Math.max(0, totalBytes - freeBytes);
    const usedPercent =
      totalBytes > 0 ? Math.min(100, Math.round((usedBytes / totalBytes) * 1000) / 10) : 0;

    return {
      path: path.parse(targetPath).root || targetPath,
      totalBytes,
      usedBytes,
      freeBytes,
      usedPercent,
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const [disk, dbSizeRows, tableRows, scriptAgg, syncedCount] =
      await Promise.all([
        readDiskStorage(),
        prisma.$queryRaw<DbSizeRow[]>`
          SELECT pg_database_size(current_database())::text AS bytes
        `,
        prisma.$queryRaw<TableSizeRow[]>`
          SELECT
            c.relname AS table_name,
            pg_total_relation_size(c.oid)::text AS total_bytes,
            pg_relation_size(c.oid)::text AS table_bytes,
            pg_indexes_size(c.oid)::text AS index_bytes,
            GREATEST(c.reltuples, 0)::bigint::text AS row_count
          FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public' AND c.relkind = 'r'
          ORDER BY pg_total_relation_size(c.oid) DESC
        `,
        prisma.script.aggregate({
          _count: { _all: true },
          _sum: { rawSize: true, gzipSize: true },
        }),
        prisma.script.count({
          where: {
            OR: [{ gzipSize: { gt: 0 } }, { rawSize: { gt: 0 } }],
          },
        }),
      ]);

    const dbTotalBytes = Number(dbSizeRows[0]?.bytes ?? 0);
    const tables: DbTableSizeDTO[] = tableRows.map((row) => ({
      tableName: row.table_name,
      totalBytes: Number(row.total_bytes) || 0,
      tableBytes: Number(row.table_bytes) || 0,
      indexBytes: Number(row.index_bytes) || 0,
      rowCount: Number(row.row_count) || 0,
    }));

    const rawBytes = scriptAgg._sum.rawSize ?? 0;
    const gzipBytes = scriptAgg._sum.gzipSize ?? 0;
    const savedPercent =
      rawBytes > 0 ? Math.max(0, Math.round((1 - gzipBytes / rawBytes) * 100)) : 0;

    const storage: ServerStorageDTO = {
      checkedAt: new Date().toISOString(),
      disk,
      database: {
        totalBytes: Number.isFinite(dbTotalBytes) ? dbTotalBytes : 0,
        tables,
      },
      scripts: {
        scriptCount: scriptAgg._count._all,
        syncedCount,
        rawBytes,
        gzipBytes,
        savedPercent,
      },
    };

    return NextResponse.json({ storage }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "โหลดข้อมูลพื้นที่จัดเก็บไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
