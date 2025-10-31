"use client";
import { useEffect, useState, useCallback } from "react";

type CardRes = {
  card: null | {
    id: string;
    dueAt: string;
    pinned: boolean;
    word: { headword: string; meaning: string; pos?: string | null; example?: string | null };
  };
};

export default function Home() {
  const [card, setCard] = useState<CardRes["card"]>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchNext = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/review/next");
      const data: CardRes = await r.json();
      setCard(data.card);
      setShowAnswer(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchNext(); }, [fetchNext]);

  const sendAnswer = async (rating: 0 | 1 | 2 | 3) => {
    if (!card) return;
    setLoading(true);
    try {
      await fetch("/api/review/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId: card.id, rating }),
      });
      await fetchNext();
    } finally {
      setLoading(false);
    }
  };

  // キーボードショートカット: Space=答え, 1/2/3/4 = Again/Hard/Good/Easy
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        if (!showAnswer) setShowAnswer(true);
        return;
      }
      if (!showAnswer) return;
      if (e.key === "1") sendAnswer(0);
      if (e.key === "2") sendAnswer(1);
      if (e.key === "3") sendAnswer(2);
      if (e.key === "4") sendAnswer(3);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showAnswer, card]);

  if (loading && !card) return <main className="p-6 text-center">Loading...</main>;
  if (!card) return <main className="p-6 text-center">今日は復習カードがありません！</main>;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-800">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-md text-center">
        <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
          <span>{card.word.pos ?? ""}</span>
          {card.pinned && <span className="rounded-full px-2 py-0.5 bg-red-100 text-red-600">苦手</span>}
        </div>

        <h1 className="text-4xl font-bold mb-6">{card.word.headword}</h1>

        {!showAnswer ? (
          <button
            onClick={() => setShowAnswer(true)}
            disabled={loading}
            className="bg-black text-white px-6 py-2 rounded-xl hover:opacity-90 disabled:opacity-50"
          >
            答えを見る（Space）
          </button>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-2xl mb-2">{card.word.meaning}</p>
              {card.word.example && <p className="text-gray-600">例: {card.word.example}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-4">
              <button onClick={() => sendAnswer(0)} className="px-3 py-2 rounded-lg border hover:bg-gray-50">1. Again</button>
              <button onClick={() => sendAnswer(1)} className="px-3 py-2 rounded-lg border hover:bg-gray-50">2. Hard</button>
              <button onClick={() => sendAnswer(2)} className="px-3 py-2 rounded-lg border hover:bg-gray-50">3. Good</button>
              <button onClick={() => sendAnswer(3)} className="px-3 py-2 rounded-lg border hover:bg-gray-50">4. Easy</button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 text-sm text-gray-500">
        {loading ? "送信中…" : "Space:答え  /  1-4:評価"}
      </div>
    </main>
  );
}
