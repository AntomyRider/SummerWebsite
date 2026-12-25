import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUserRole, serializeAdminUser } from "@/lib/user";

const USER_SELECT = {
  id: true,
  discordId: true,
  username: true,
  email: true,
  avatar: true,
  balance: true,
  role: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      orders: true,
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
    const roleParam = request.nextUrl.searchParams.get("role")?.trim();

    if (roleParam && !isUserRole(roleParam)) {
      return NextResponse.json(
        { error: "Role query param must be 'USER' or 'ADMIN'." },
        { status: 400 }
      );
    }

    const users = await prisma.user.findMany({
      where: {
        ...(roleParam && isUserRole(roleParam) ? { role: roleParam } : {}),
        ...(search
          ? {
              OR: [
                { username: { contains: search, mode: "insensitive" } },
                { discordId: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: USER_SELECT,
    });

    return NextResponse.json({
      users: users.map(serializeAdminUser),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load users." },
      { status: 500 }
    );
  }
}
