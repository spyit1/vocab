import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET() {
  const now = new Date();
  const card = await prisma.card.findFirst({
    where: { dueAt: { lte: now } },
    orderBy: [{ pinned: "desc" }, { dueAt: "asc" }],
    include: { word: true },
  });

  return NextResponse.json({ card: card ?? null });
}
