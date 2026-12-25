import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import {
  generateUniqueKeys,
  isKeyType,
  serializeKeyBatch,
  serializeKeyBatchDetail,
  validateGenerateKeysInput,
} from "@/lib/keyGen";
import { prisma } from "@/lib/prisma";

const BATCH_SELECT = {
  id: true,
  name: true,
  prefix: true,
  type: true,
  scriptId: true,
  script: {
    select: {
      id: true,
      name: true,
      slug: true,
    },
  },
  durationDays: true,
  count: true,
  createdAt: true,
  createdBy: {
    select: {
      id: true,
      username: true,
      discordId: true,
      avatar: true,
    },
  },
} as const;

const BATCH_DETAIL_SELECT = {
  ...BATCH_SELECT,
  keys: {
    orderBy: { createdAt: "asc" as const },
    select: {
      id: true,
      key: true,
      type: true,
      durationDays: true,
      status: true,
      hwid: true,
      redeemedAt: true,
      expiresAt: true,
      createdAt: true,
    },
  },
} as const;

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const typeParam = request.nextUrl.searchParams.get("type")?.trim();

    if (typeParam && !isKeyType(typeParam)) {
      return NextResponse.json(
        { error: "type query param must be 'PROGRAM' or 'SCRIPT'." },
        { status: 400 }
      );
    }

    const batches = await prisma.keyBatch.findMany({
      where: {
        ...(typeParam && isKeyType(typeParam) ? { type: typeParam } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { prefix: { contains: search, mode: "insensitive" } },
                {
                  createdBy: {
                    username: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: BATCH_SELECT,
    });

    return NextResponse.json({
      batches: batches.map(serializeKeyBatch),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load key batches." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = validateGenerateKeysInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { name, prefix, type, scriptId, durationDays, count } = parsed.data;

  try {
    if (type === "SCRIPT") {
      if (!scriptId || !isValidUuid(scriptId)) {
        return NextResponse.json(
          { error: "กรุณาเลือกสคริปต์ / เกมที่ถูกต้อง" },
          { status: 400 }
        );
      }
      const script = await prisma.script.findUnique({
        where: { id: scriptId },
        select: { id: true },
      });
      if (!script) {
        return NextResponse.json(
          { error: "ไม่พบสคริปต์ที่เลือกในระบบ" },
          { status: 404 }
        );
      }
    }

    let created = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      const keys = generateUniqueKeys(prefix, count);
      try {
        created = await prisma.keyBatch.create({
          data: {
            name,
            prefix,
            type,
            scriptId,
            durationDays,
            count,
            createdById: auth.user.id,
            keys: {
              create: keys.map((key) => ({
                key,
                type,
                durationDays,
              })),
            },
          },
          select: BATCH_DETAIL_SELECT,
        });
        break;
      } catch (error) {
        if (getPrismaErrorCode(error) === "P2002" && attempt < 2) {
          continue;
        }
        throw error;
      }
    }

    if (!created) {
      return NextResponse.json(
        { error: "Failed to generate unique keys. Please retry." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { batch: serializeKeyBatchDetail(created) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to generate keys." },
      { status: 500 }
    );
  }
}
