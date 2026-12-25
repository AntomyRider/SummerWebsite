export type DiskStorageDTO = {
  path: string;
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
  usedPercent: number;
};

export type DbTableSizeDTO = {
  tableName: string;
  totalBytes: number;
  tableBytes: number;
  indexBytes: number;
  rowCount: number;
};

export type ScriptStorageDTO = {
  scriptCount: number;
  syncedCount: number;
  rawBytes: number;
  gzipBytes: number;
  savedPercent: number;
};

export type ServerStorageDTO = {
  checkedAt: string;
  disk: DiskStorageDTO | null;
  database: {
    totalBytes: number;
    tables: DbTableSizeDTO[];
  };
  scripts: ScriptStorageDTO;
};

export function formatStorageBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }
  const decimals = unitIdx === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[unitIdx]}`;
}
