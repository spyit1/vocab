import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Rating = 0 | 1 | 2 | 3; // 0:Again, 1:Hard, 2:Good, 3:Easy

function addDaysJST(base: Date, days: number) {
  // 単純に日数を足す（MVPではJST考慮しすぎない）
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function updateByRating(card: {
  ease: number; interval: number; reps: number; lapses: number;
}, rating: Rating) {
  let { ease, interval, reps, lapses } = card;

  if (rating === 0) {
    // Again
    lapses += 1;
    reps = 0;
    interval = 1;
    ease = Math.max(1.3, ease - 0.2);
  } else {
    // Hard/Good/Easy
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.round(interval * ease);

    if (rating === 1) ease = Math.max(1.3, ease - 0.15); // Hard
    if (rating === 3) ease = ease + 0.15;                 // Easy (+)
  }

  const nextDue = addDaysJST(new Date(), interval);
  return { ease, interval, reps, lapses, dueAt: nextDue };
}

export async function POST(req: Request) {
  try {
    const { cardId, rating } = (await req.json()) as { cardId?: string; rating?: Rating };

    if (!cardId || rating === undefined || rating === null) {
      return NextResponse.json({ error: "cardId and rating are required" }, { status: 400 });
    }

    // 現在のカード取得
    const card = await prisma.card.findUnique({ where: { id: cardId } });
    if (!card) return NextResponse.json({ error: "Card not found" }, { status: 404 });

    const next = updateByRating(card, rating);

    // 失敗回数やpinnedの簡易調整（MVP）
    let failCount = card.failCount ?? 0;
    let pinned = card.pinned ?? false;
    if (rating === 0) {
      failCount = Math.min(99, failCount + 1);
      if (failCount >= 2) pinned = true;
    } else {
      failCount = Math.max(0, failCount - 1);
      if (failCount === 0 && rating >= 2) pinned = false; // 成績が安定したら解除
    }

    const updated = await prisma.card.update({
      where: { id: cardId },
      data: {
        ease: next.ease,
        interval: next.interval,
        reps: next.reps,
        lapses: next.lapses,
        dueAt: next.dueAt,
        failCount,
        pinned,
      },
    });

    return NextResponse.json({ ok: true, card: updated });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
