#!/usr/bin/env node
/**
 * Imports legacy MariaDB `User` rows (NDJSON or JSON array) into PostgreSQL `"User"`.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." node scripts/import-legacy-users.mjs /path/to/users.ndjson --dry-run
 *   DATABASE_URL="postgresql://..." node scripts/import-legacy-users.mjs /path/to/users.ndjson
 *
 * Expected input fields per row:
 *   { id, discordId, name, avatar, balance, role, createdAt, updatedAt }
 *
 * Safe to re-run (idempotent upsert on "discordId").
 */

import fs from "node:fs";
import pg from "pg";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const filePath = args.find((a) => !a.startsWith("--"));

if (!filePath) {
  console.error("Usage: node scripts/import-legacy-users.mjs <users.ndjson|users.json> [--dry-run]");
  process.exit(1);
}

if (!fs.existsSync(filePath)) {
  console.error(`File not found: ${filePath}`);
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!dryRun && !databaseUrl) {
  console.error("DATABASE_URL environment variable is required.");
  process.exit(1);
}

const raw = fs.readFileSync(filePath, "utf8").trim();
if (!raw) {
  console.error("Input file is empty.");
  process.exit(1);
}

/** @type {Array<Record<string, unknown>>} */
let rows = [];
if (raw.startsWith("[")) {
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("Expected JSON array.");
  rows = parsed;
} else {
  rows = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      try {
        return JSON.parse(line);
      } catch (err) {
        throw new Error(`Invalid JSON on line ${idx + 1}: ${err.message}`);
      }
    });
}

const normalized = rows.map((r, idx) => {
  const discordId = String(r.discordId ?? "").trim();
  if (!discordId) {
    throw new Error(`Row ${idx + 1} missing discordId.`);
  }
  const id = String(r.id ?? "").trim();
  if (!id) {
    throw new Error(`Row ${idx + 1} missing id.`);
  }
  const username = String(r.username ?? r.name ?? "Unknown").trim() || "Unknown";
  const avatar = r.avatar == null || String(r.avatar).trim() === "" ? null : String(r.avatar).trim();
  const balanceNum = Number(r.balance ?? 0);
  if (!Number.isFinite(balanceNum) || balanceNum < 0) {
    throw new Error(`Row ${idx + 1} invalid balance: ${String(r.balance)}`);
  }
  const balance = balanceNum.toFixed(2);
  const role = String(r.role ?? "USER").toUpperCase() === "ADMIN" ? "ADMIN" : "USER";
  const createdAt = r.createdAt ? new Date(String(r.createdAt)) : new Date();
  const updatedAt = r.updatedAt ? new Date(String(r.updatedAt)) : createdAt;

  if (Number.isNaN(createdAt.getTime()) || Number.isNaN(updatedAt.getTime())) {
    throw new Error(`Row ${idx + 1} invalid timestamp.`);
  }

  return { id, discordId, username, avatar, balance, role, createdAt, updatedAt };
});

const totalBalance = normalized.reduce((sum, u) => sum + Number(u.balance), 0);
const adminCount = normalized.filter((u) => u.role === "ADMIN").length;
const nonZeroCount = normalized.filter((u) => Number(u.balance) > 0).length;

console.log(
  `Parsed ${normalized.length} users (admins: ${adminCount}, balance > 0: ${nonZeroCount}, total balance: ${totalBalance.toFixed(2)} THB)`
);

if (dryRun) {
  console.log("Dry-run mode: no database changes made.");
  process.exit(0);
}

const pool = new pg.Pool({ connectionString: databaseUrl });
const client = await pool.connect();

try {
  await client.query("BEGIN");

  let inserted = 0;
  let updated = 0;

  for (const u of normalized) {
    const res = await client.query(
      `
      INSERT INTO "User" ("id", "discordId", "username", "email", "avatar", "balance", "role", "createdAt", "updatedAt")
      VALUES ($1, $2, $3, NULL, $4, $5::decimal(10,2), $6::"Role", $7, $8)
      ON CONFLICT ("discordId") DO UPDATE SET
        "username" = EXCLUDED."username",
        "avatar" = EXCLUDED."avatar",
        "balance" = EXCLUDED."balance",
        "role" = EXCLUDED."role",
        "updatedAt" = EXCLUDED."updatedAt"
      RETURNING (xmax = 0) AS inserted;
      `,
      [u.id, u.discordId, u.username, u.avatar, u.balance, u.role, u.createdAt, u.updatedAt]
    );

    if (res.rows[0]?.inserted) inserted += 1;
    else updated += 1;
  }

  await client.query("COMMIT");
  console.log(`Done. Inserted: ${inserted}, Updated: ${updated}`);
} catch (err) {
  await client.query("ROLLBACK");
  console.error("Import failed, rolled back:", err.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
