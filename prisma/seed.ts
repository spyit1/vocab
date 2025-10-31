// prisma/seed.ts
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const words = [
  { headword: "abandon", meaning: "やめる; 放棄する", pos: "v.", example: "He abandoned the plan." },
  { headword: "ability", meaning: "能力", pos: "n.", example: "She has the ability to lead." },
];

async function main() {
  for (const w of words) {
    const word = await prisma.word.create({ data: w });
    await prisma.card.create({
      data: {
        wordId: word.id,
        ease: 2.5,
        interval: 0,
        reps: 0,
        lapses: 0,
        dueAt: new Date(),
      },
    });
  }
  console.log("Seed data inserted!");
}

main().finally(() => prisma.$disconnect());
