#!/usr/bin/env node
/**
 * Imports legacy MariaDB `hertz_db.sql` history (`Order`, `Payment`, `Key`)
 * directly into PostgreSQL without touching `Category`, `Product`, or
 * double-crediting `User.balance`.
 *
 * Usage:
 *   node scripts/import-legacy-hertz.mjs /path/to/hertz_db.sql --dry-run
 *   DATABASE_URL="postgresql://..." node scripts/import-legacy-hertz.mjs /path/to/hertz_db.sql
 *
 * Optional flags:
 *   --dry-run                  Parse and validate only; no DB changes.
 *   --skip-keys                Import Orders and Payments only; skip KeyBatch/LicenseKey.
 *   --receiver-phone=08xxxxxxx Store receiverPhone for imported TrueMoney transactions (default: "legacy").
 *   --ban-keys=KEY1,KEY2       Import matching legacy keys with status BANNED (e.g. exposed keys).
 *
 * Safe to re-run (idempotent via ON CONFLICT DO NOTHING and voucherCode checks).
 * Never prints raw license keys or voucher codes to stdout.
 */

import fs from "node:fs";
import pg from "pg";

const LEGACY_BATCH_ID = "legacy-hertz-program-batch";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const skipKeys = args.includes("--skip-keys");
const filePath = args.find((a) => !a.startsWith("--"));

const receiverPhoneArg = args.find((a) => a.startsWith("--receiver-phone="));
const receiverPhone = receiverPhoneArg
  ? receiverPhoneArg.slice("--receiver-phone=".length).trim() || "legacy"
  : "legacy";

const banKeysArg = args.find((a) => a.startsWith("--ban-keys="));
const bannedKeySet = new Set(
  banKeysArg
    ? banKeysArg
        .slice("--ban-keys=".length)
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : []
);

if (!filePath) {
  console.error(
    "Usage: node scripts/import-legacy-hertz.mjs <hertz_db.sql> [--dry-run] [--skip-keys] [--receiver-phone=...] [--ban-keys=K1,K2]"
  );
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

/**
 * Unescapes a MariaDB single-quoted string literal (without outer quotes).
 * @param {string} raw
 * @returns {string}
 */
function unescapeSqlString(raw) {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      i += 1;
      const next = raw[i];
      switch (next) {
        case "0":
          out += "\0";
          break;
        case "b":
          out += "\b";
          break;
        case "n":
          out += "\n";
          break;
        case "r":
          out += "\r";
          break;
        case "t":
          out += "\t";
          break;
        case "Z":
          out += "\x1a";
          break;
        case "'":
          out += "'";
          break;
        case '"':
          out += '"';
          break;
        case "\\":
          out += "\\";
          break;
        default:
          out += next;
          break;
      }
    } else if (ch === "'" && raw[i + 1] === "'") {
      out += "'";
      i += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Parses all tuples from every `INSERT INTO \`tableName\` VALUES ...;` statement.
 * @param {string} sql
 * @param {string} tableName
 * @returns {Array<Array<string | null>>}
 */
function parseTableInserts(sql, tableName) {
  const escaped = tableName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headerRe = new RegExp(`INSERT INTO \`${escaped}\`(?:\\s*\\([^)]*\\))?\\s+VALUES`, "gi");
  /** @type {Array<Array<string | null>>} */
  const rows = [];

  let match;
  while ((match = headerRe.exec(sql)) !== null) {
    let i = match.index + match[0].length;
    const len = sql.length;

    while (i < len) {
      // Skip whitespace and commas between tuples
      while (i < len && /[\s,]/.test(sql[i])) i += 1;
      if (i >= len || sql[i] === ";") break;
      if (sql[i] !== "(") {
        throw new Error(
          `Unexpected token '${sql.slice(i, i + 20)}' while parsing table \`${tableName}\`.`
        );
      }
      i += 1; // skip '('

      /** @type {Array<string | null>} */
      const tuple = [];

      while (i < len) {
        while (i < len && /\s/.test(sql[i])) i += 1;

        if (sql[i] === "'") {
          i += 1;
          const start = i;
          while (i < len) {
            if (sql[i] === "\\") {
              i += 2;
              continue;
            }
            if (sql[i] === "'") {
              if (sql[i + 1] === "'") {
                i += 2;
                continue;
              }
              break;
            }
            i += 1;
          }
          tuple.push(unescapeSqlString(sql.slice(start, i)));
          i += 1; // skip closing quote
        } else {
          const start = i;
          while (i < len && sql[i] !== "," && sql[i] !== ")") i += 1;
          const token = sql.slice(start, i).trim();
          tuple.push(token.toUpperCase() === "NULL" ? null : token);
        }

        while (i < len && /\s/.test(sql[i])) i += 1;
        if (sql[i] === ",") {
          i += 1;
          continue;
        }
        if (sql[i] === ")") {
          i += 1; // skip ')'
          break;
        }
        throw new Error(
          `Malformed tuple near '${sql.slice(i, i + 20)}' in table \`${tableName}\`.`
        );
      }

      rows.push(tuple);
    }
  }

  return rows;
}

/**
 * Parses MariaDB datetime string (UTC) into JS Date.
 * @param {string | null} value
 * @returns {Date | null}
 */
function parseSqlDate(value) {
  if (!value) return null;
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const withZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(normalized)
    ? normalized
    : `${normalized}Z`;
  const d = new Date(withZone);
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid timestamp: ${value}`);
  }
  return d;
}

/**
 * Validates and formats a decimal string with 2 fractional digits.
 * @param {string | null} value
 * @param {string} label
 * @returns {string}
 */
function parseMoney(value, label) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`Invalid money value for ${label}: ${String(value)}`);
  }
  return num.toFixed(2);
}

const sql = fs.readFileSync(filePath, "utf8");
const now = new Date();

// 1) User: (id, discordId, name, avatar, createdAt, updatedAt, balance, role)
const rawUsers = parseTableInserts(sql, "User");
const legacyUsers = rawUsers.map((r, idx) => {
  if (r.length !== 8) {
    throw new Error(`User row ${idx + 1} expected 8 columns, got ${r.length}`);
  }
  const balance = parseMoney(r[6], `User[${idx + 1}].balance`);
  const role = String(r[7] ?? "USER").toUpperCase() === "ADMIN" ? "ADMIN" : "USER";
  const createdAt = parseSqlDate(r[4]) ?? now;
  const updatedAt = parseSqlDate(r[5]) ?? createdAt;
  return {
    id: String(r[0] ?? "").trim(),
    discordId: String(r[1] ?? "").trim(),
    username: String(r[2] ?? "Unknown").trim() || "Unknown",
    avatar: r[3] ? String(r[3]).trim() : null,
    createdAt,
    updatedAt,
    balance,
    role,
  };
});

const legacyUserById = new Map(legacyUsers.map((u) => [u.id, u]));

// 2) Key: (id, code, isActive, durationDays, hwid, activatedAt, hwidResetAt, expiresAt, createdAt, updatedAt)
const rawKeys = parseTableInserts(sql, "Key");
const legacyKeys = rawKeys.map((r, idx) => {
  if (r.length !== 10) {
    throw new Error(`Key row ${idx + 1} expected 10 columns, got ${r.length}`);
  }
  const id = String(r[0] ?? "").trim();
  const key = String(r[1] ?? "").trim();
  if (!id || !key) {
    throw new Error(`Key row ${idx + 1} missing id or code`);
  }
  const isActive = r[2] === "1" || String(r[2]).toLowerCase() === "true";
  const durationDays = Number.parseInt(String(r[3] ?? "30"), 10);
  if (!Number.isFinite(durationDays) || durationDays <= 0) {
    throw new Error(`Key row ${idx + 1} invalid durationDays: ${String(r[3])}`);
  }
  const hwid = r[4] ? String(r[4]).trim() : null;
  const activatedAt = parseSqlDate(r[5]);
  const hwidResetAt = parseSqlDate(r[6]);
  const expiresAt = parseSqlDate(r[7]);
  const createdAt = parseSqlDate(r[8]) ?? now;

  let status = "ACTIVE";
  if (bannedKeySet.has(key) || !isActive) {
    status = "BANNED";
  } else if (!activatedAt) {
    status = "UNUSED";
  } else if (expiresAt && expiresAt.getTime() <= now.getTime()) {
    status = "EXPIRED";
  }

  return {
    id,
    key,
    durationDays,
    status,
    hwid,
    hwidResetAt,
    redeemedAt: activatedAt,
    expiresAt,
    createdAt,
  };
});

// 3) Order: (id, userId, productId, productName, productImage, price, quantity, deliveredStock, createdAt, updatedAt)
const rawOrders = parseTableInserts(sql, "Order");
const legacyOrders = rawOrders.map((r, idx) => {
  if (r.length !== 10) {
    throw new Error(`Order row ${idx + 1} expected 10 columns, got ${r.length}`);
  }
  const id = String(r[0] ?? "").trim();
  const userId = String(r[1] ?? "").trim();
  if (!id || !userId) {
    throw new Error(`Order row ${idx + 1} missing id or userId`);
  }
  const productName = String(r[3] ?? "Legacy Product").trim() || "Legacy Product";
  const unitPrice = parseMoney(r[5], `Order[${idx + 1}].price`);
  const quantity = Number.parseInt(String(r[6] ?? "1"), 10);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error(`Order row ${idx + 1} invalid quantity: ${String(r[6])}`);
  }
  const totalPrice = (Number(unitPrice) * quantity).toFixed(2);
  const deliveredData = r[7] == null ? null : String(r[7]);
  const createdAt = parseSqlDate(r[8]) ?? now;
  const updatedAt = parseSqlDate(r[9]) ?? createdAt;

  return {
    id,
    oldUserId: userId,
    productName,
    unitPrice,
    quantity,
    totalPrice,
    deliveredData,
    createdAt,
    updatedAt,
  };
});

// 4) Payment: (id, userId, amount, method, status, voucherCode, senderName, note, createdAt, updatedAt)
const rawPayments = parseTableInserts(sql, "Payment");
const legacyPayments = rawPayments.map((r, idx) => {
  if (r.length !== 10) {
    throw new Error(`Payment row ${idx + 1} expected 10 columns, got ${r.length}`);
  }
  const id = String(r[0] ?? "").trim();
  const userId = String(r[1] ?? "").trim();
  if (!id || !userId) {
    throw new Error(`Payment row ${idx + 1} missing id or userId`);
  }
  const amount = parseMoney(r[2], `Payment[${idx + 1}].amount`);
  const rawMethod = String(r[3] ?? "TRUEMONEY").toUpperCase();
  const method = rawMethod === "BANKING" ? "BANKING" : "TRUEMONEY";
  const rawStatus = String(r[4] ?? "SUCCESS").toUpperCase();
  const status =
    rawStatus === "PENDING" || rawStatus === "REJECTED" ? rawStatus : "SUCCESS";
  const voucherCode = r[5] ? String(r[5]).trim() : null;
  const senderName = r[6] ? String(r[6]).trim() : null;
  const note = r[7] ? String(r[7]).trim() : null;
  const createdAt = parseSqlDate(r[8]) ?? now;
  const updatedAt = parseSqlDate(r[9]) ?? createdAt;

  return {
    id,
    oldUserId: userId,
    amount,
    method,
    status,
    voucherCode,
    senderName,
    note,
    createdAt,
    updatedAt,
  };
});

const keyStats = legacyKeys.reduce(
  (acc, k) => {
    acc[k.status] = (acc[k.status] ?? 0) + 1;
    return acc;
  },
  /** @type {Record<string, number>} */ ({})
);
const orderTotal = legacyOrders.reduce((s, o) => s + Number(o.totalPrice), 0);
const multiQtyOrders = legacyOrders.filter((o) => o.quantity > 1).length;
const paymentTotal = legacyPayments
  .filter((p) => p.status === "SUCCESS")
  .reduce((s, p) => s + Number(p.amount), 0);
const truemoneyWithCode = legacyPayments.filter(
  (p) => p.method === "TRUEMONEY" && p.voucherCode
).length;
const forcedBans = legacyKeys.filter((k) => bannedKeySet.has(k.key)).length;

console.log(`Parsed backup: ${filePath}`);
console.log(`- Users in backup:    ${legacyUsers.length}`);
console.log(
  `- Keys in backup:     ${legacyKeys.length} (UNUSED: ${keyStats.UNUSED ?? 0}, ACTIVE: ${keyStats.ACTIVE ?? 0}, EXPIRED: ${keyStats.EXPIRED ?? 0}, BANNED: ${keyStats.BANNED ?? 0})${skipKeys ? " [SKIPPED via --skip-keys]" : ""}`
);
if (bannedKeySet.size > 0) {
  console.log(`  (--ban-keys matched ${forcedBans}/${bannedKeySet.size} keys)`);
}
console.log(
  `- Orders in backup:   ${legacyOrders.length} (total: ${orderTotal.toFixed(2)} THB, qty > 1: ${multiQtyOrders})`
);
console.log(
  `- Payments in backup: ${legacyPayments.length} (SUCCESS total: ${paymentTotal.toFixed(2)} THB, TrueMoney w/ voucherCode: ${truemoneyWithCode})`
);

if (dryRun) {
  console.log("Dry-run mode: no database changes made.");
  process.exit(0);
}

const pool = new pg.Pool({ connectionString: databaseUrl });
const client = await pool.connect();

try {
  await client.query("BEGIN");

  // Resolve legacy user IDs to current PostgreSQL user IDs by discordId/id.
  // Never updates balance/role/username for existing users.
  const existingUsersRes = await client.query(
    `SELECT "id", "discordId", "role" FROM "User"`
  );
  const pgUserIdByDiscord = new Map(
    existingUsersRes.rows.map((u) => [String(u.discordId), String(u.id)])
  );
  const pgUserIds = new Set(existingUsersRes.rows.map((u) => String(u.id)));
  const resolvedUserId = new Map();

  let usersCreated = 0;
  for (const lu of legacyUsers) {
    if (pgUserIdByDiscord.has(lu.discordId)) {
      resolvedUserId.set(lu.id, pgUserIdByDiscord.get(lu.discordId));
    } else if (pgUserIds.has(lu.id)) {
      resolvedUserId.set(lu.id, lu.id);
    } else {
      await client.query(
        `
        INSERT INTO "User" ("id", "discordId", "username", "email", "avatar", "balance", "role", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, NULL, $4, $5::decimal(10,2), $6::"Role", $7, $8)
        ON CONFLICT ("discordId") DO NOTHING
        `,
        [
          lu.id,
          lu.discordId,
          lu.username,
          lu.avatar,
          lu.balance,
          lu.role,
          lu.createdAt,
          lu.updatedAt,
        ]
      );
      const lookup = await client.query(
        `SELECT "id" FROM "User" WHERE "discordId" = $1`,
        [lu.discordId]
      );
      if (lookup.rows[0]?.id) {
        const newId = String(lookup.rows[0].id);
        resolvedUserId.set(lu.id, newId);
        pgUserIdByDiscord.set(lu.discordId, newId);
        pgUserIds.add(newId);
        usersCreated += 1;
      }
    }
  }

  // Import LicenseKey rows (idempotent on unique "key") unless --skip-keys is set
  let keysInserted = 0;
  let keysSkipped = 0;
  if (!skipKeys) {
    // Pick a KeyBatch owner (prefer ADMIN, fallback to any existing User)
    const ownerRes = await client.query(
      `SELECT "id" FROM "User" ORDER BY (CASE WHEN "role" = 'ADMIN' THEN 0 ELSE 1 END), "createdAt" ASC LIMIT 1`
    );
    if (!ownerRes.rows[0]?.id) {
      throw new Error("No User found in PostgreSQL to own the legacy KeyBatch.");
    }
    const batchOwnerId = String(ownerRes.rows[0].id);

    await client.query(
      `
      INSERT INTO "KeyBatch" ("id", "name", "prefix", "type", "scriptId", "durationDays", "count", "createdById", "createdAt")
      VALUES ($1, 'Legacy Hertz Import', 'HERTZ', 'PROGRAM'::"KeyType", NULL, 30, $2, $3, $4)
      ON CONFLICT ("id") DO NOTHING
      `,
      [LEGACY_BATCH_ID, legacyKeys.length, batchOwnerId, now]
    );

    for (const k of legacyKeys) {
      const res = await client.query(
        `
        INSERT INTO "LicenseKey" (
          "id", "key", "batchId", "type", "durationDays", "status",
          "hwid", "hwidResetAt", "redeemedAt", "expiresAt", "createdAt"
        )
        VALUES (
          $1, $2, $3, 'PROGRAM'::"KeyType", $4, $5::"LicenseKeyStatus",
          $6, $7, $8, $9, $10
        )
        ON CONFLICT ("key") DO NOTHING
        RETURNING "id"
        `,
        [
          k.id,
          k.key,
          LEGACY_BATCH_ID,
          k.durationDays,
          k.status,
          k.hwid,
          k.hwidResetAt,
          k.redeemedAt,
          k.expiresAt,
          k.createdAt,
        ]
      );
      if (res.rowCount && res.rowCount > 0) keysInserted += 1;
      else keysSkipped += 1;
    }

    // Keep KeyBatch.count accurate
    await client.query(
      `
      UPDATE "KeyBatch"
      SET "count" = (SELECT COUNT(*)::int FROM "LicenseKey" WHERE "batchId" = $1)
      WHERE "id" = $1
      `,
      [LEGACY_BATCH_ID]
    );
  }

  // Import Order + OrderItem rows (productId NULL so new Product rows are untouched)
  let ordersInserted = 0;
  let ordersSkipped = 0;
  let ordersMissingUser = 0;
  for (const o of legacyOrders) {
    const targetUserId = resolvedUserId.get(o.oldUserId);
    if (!targetUserId) {
      if (!legacyUserById.has(o.oldUserId)) {
        ordersMissingUser += 1;
        continue;
      }
      ordersMissingUser += 1;
      continue;
    }
    const orderRes = await client.query(
      `
      INSERT INTO "Order" ("id", "userId", "totalPrice", "status", "createdAt", "updatedAt")
      VALUES ($1, $2, $3::decimal(10,2), 'COMPLETED'::"OrderStatus", $4, $5)
      ON CONFLICT ("id") DO NOTHING
      RETURNING "id"
      `,
      [o.id, targetUserId, o.totalPrice, o.createdAt, o.updatedAt]
    );
    if (!orderRes.rowCount) {
      ordersSkipped += 1;
      continue;
    }
    await client.query(
      `
      INSERT INTO "OrderItem" ("id", "orderId", "productId", "productName", "unitPrice", "quantity", "deliveredData", "createdAt")
      VALUES ($1, $2, NULL, $3, $4::decimal(10,2), $5, $6, $7)
      ON CONFLICT ("id") DO NOTHING
      `,
      [
        `${o.id}-item`,
        o.id,
        o.productName,
        o.unitPrice,
        o.quantity,
        o.deliveredData,
        o.createdAt,
      ]
    );
    ordersInserted += 1;
  }

  // Import Payment + TruemoneyTransaction rows (NEVER modifies User.balance)
  let paymentsInserted = 0;
  let paymentsSkipped = 0;
  let paymentsMissingUser = 0;
  for (const p of legacyPayments) {
    const targetUserId = resolvedUserId.get(p.oldUserId);
    if (!targetUserId) {
      paymentsMissingUser += 1;
      continue;
    }

    if (p.method === "TRUEMONEY" && p.voucherCode) {
      const existingVoucher = await client.query(
        `SELECT "id" FROM "TruemoneyTransaction" WHERE "voucherCode" = $1`,
        [p.voucherCode]
      );
      if (existingVoucher.rowCount && existingVoucher.rowCount > 0) {
        paymentsSkipped += 1;
        continue;
      }
    }

    const payRes = await client.query(
      `
      INSERT INTO "Payment" ("id", "userId", "amount", "method", "status", "note", "createdAt", "updatedAt")
      VALUES ($1, $2, $3::decimal(10,2), $4::"PaymentMethod", $5::"PaymentStatus", $6, $7, $8)
      ON CONFLICT ("id") DO NOTHING
      RETURNING "id"
      `,
      [p.id, targetUserId, p.amount, p.method, p.status, p.note, p.createdAt, p.updatedAt]
    );
    if (!payRes.rowCount) {
      paymentsSkipped += 1;
      continue;
    }

    if (p.method === "TRUEMONEY" && p.voucherCode) {
      await client.query(
        `
        INSERT INTO "TruemoneyTransaction" ("id", "paymentId", "voucherCode", "receiverPhone", "senderName", "redeemedAt")
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT ("voucherCode") DO NOTHING
        `,
        [`${p.id}-tm`, p.id, p.voucherCode, receiverPhone, p.senderName, p.createdAt]
      );
    }

    paymentsInserted += 1;
  }

  await client.query("COMMIT");
  console.log("Import committed successfully:");
  console.log(`- Users created (missing only): ${usersCreated}`);
  console.log(
    `- Keys inserted: ${keysInserted}, skipped: ${keysSkipped}${skipKeys ? " [SKIPPED]" : ""}`
  );
  console.log(
    `- Orders inserted: ${ordersInserted}, skipped: ${ordersSkipped}, missingUser: ${ordersMissingUser}`
  );
  console.log(
    `- Payments inserted: ${paymentsInserted}, skipped: ${paymentsSkipped}, missingUser: ${paymentsMissingUser}`
  );
} catch (err) {
  await client.query("ROLLBACK");
  console.error("Import failed, rolled back:", err.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
