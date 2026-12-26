import Masthead from "@/components/Masthead";
import { geminiModel, hasGemini } from "@/lib/llm";
import { getStats } from "@/lib/stats";
import type { ReactNode } from "react";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const s = await getStats();
  const dateline = new Date()
    .toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    .toUpperCase();
  return (
    <div className="min-h-screen">
      <Masthead
        engine={hasGemini() ? "gemini" : "local"}
        model={geminiModel()}
        dateline={`${dateline} · The Reader's Edition`}
        minutesSaved={Math.round(s.minutesSaved)}
      />
      <main className="pb-28 lg:pb-14">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">{children}</div>
      </main>
    </div>
  );
}
