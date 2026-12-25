import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getPrismaErrorCode, isValidUuid } from "@/lib/category";
import {
  isKeyType,
  isLicenseKeyStatus,
  serializeLicenseKey,
  validateManualLicenseKeyInput,
} from "@/lib/keyGen";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await requireAdminUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const typeParam = request.nextUrl.searchParams.get("type")?.trim();
    const statusParam = request.nextUrl.searchParams.get("status")?.trim();
    const search = request.nextUrl.searchParams.get("search")?.trim();

    if (typeParam && !isKeyType(typeParam)) {
      return NextResponse.json(
        { error: "type query param must be 'PROGRAM' or 'SCRIPT'." },
        { status: 400 }
      );
    }

    if (statusParam && !isLicenseKeyStatus(statusParam)) {
      return NextResponse.json(
        { error: "Invalid status query param." },
        { status: 400 }
      );
    }

    const keys = await prisma.licenseKey.findMany({
      where: {
        ...(typeParam && isKeyType(typeParam) ? { type: typeParam } : {}),
        ...(statusParam && isLicenseKeyStatus(statusParam)
          ? { status: statusParam }
          : {}),
        ...(search
          ? {
              OR: [
                { key: { contains: search, mode: "insensitive" } },
                { hwid: { contains: search, mode: "insensitive" } },
                {
                  batch: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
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
        batch: {
          select: {
            id: true,
            name: true,
            prefix: true,
            scriptId: true,
            script: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      keys: keys.map((item) => ({
        ...serializeLicenseKey(item),
        batch: item.batch,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load license keys." },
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
      { error: "ข้อมูลคำขอไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const parsed = validateManualLicenseKeyInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { key, name, type, scriptId, durationDays, status, expiresAt, hwid } =
    parsed.data;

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

    const existing = await prisma.licenseKey.findUnique({
      where: { key },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "รหัสคีย์นี้มีอยู่ในระบบแล้ว" },
        { status: 400 }
      );
    }

    const redeemedAt =
      status === "ACTIVE" || status === "EXPIRED" || expiresAt
        ? new Date()
        : null;

    const createdBatch = await prisma.keyBatch.create({
      data: {
        name,
        prefix: "IMPORT",
        type,
        scriptId,
        durationDays,
        count: 1,
        createdById: auth.user.id,
        keys: {
          create: {
            key,
            type,
            durationDays,
            status,
            hwid,
            redeemedAt,
            expiresAt,
          },
        },
      },
      select: {
        id: true,
        name: true,
        prefix: true,
        scriptId: true,
        script: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        keys: {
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
      },
    });

    const createdKey = createdBatch.keys[0];
    return NextResponse.json(
      {
        licenseKey: {
          ...serializeLicenseKey(createdKey),
          batch: {
            id: createdBatch.id,
            name: createdBatch.name,
            prefix: createdBatch.prefix,
            scriptId: createdBatch.scriptId,
            script: createdBatch.script,
          },
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return NextResponse.json(
        { error: "รหัสคีย์นี้มีอยู่ในระบบแล้ว" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "เพิ่มคีย์ไม่สำเร็จ" },
      { status: 500 }
    );
  }
}
