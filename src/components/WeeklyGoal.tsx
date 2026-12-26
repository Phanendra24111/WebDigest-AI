"use client";

import { Minus, Plus, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { Ring } from "./Charts";
import Confetti from "./Confetti";

const KEY = "wd-weekly-goal";

/** A weekly reading target the user can tweak. Stored in the browser. */
export default function WeeklyGoal({ done }: { done: number }) {
  const [goal, setGoal] = useState(5);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(KEY));
      if (v >= 1 && v <= 50) setGoal(v);
    } catch {}
    setReady(true);
  }, []);

  const change = (d: number) => {
    const n = Math.max(1, Math.min(50, goal + d));
    setGoal(n);
    try {
      localStorage.setItem(KEY, String(n));
    } catch {}
  };

  const hit = done >= goal;
  const left = Math.max(0, goal - done);

  return (
    <div className="card card-tone relative flex h-full flex-col items-center p-6 pt-7 text-center" style={{ ["--tone" as string]: "var(--c-sky)" }}>
      {hit && ready && <Confetti count={36} />}
      <div className="label mb-3 flex items-center gap-1.5">
        <Target className="h-3.5 w-3.5 text-sky" /> Weekly goal
      </div>
      <Ring value={Math.min(1, done / goal)} size={124} label={`${done}/${goal}`} sub="this week" />
      <p className="mt-4 text-sm font-semibold">
        {hit ? "Goal smashed — treat yourself! 🎉" : done === 0 ? "Digest your first one to get going." : `${left} more to hit your goal.`}
      </p>
      <div className="mt-3 inline-flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-0.5">
        <button className="btn btn-ghost btn-sm !p-1.5" onClick={() => change(-1)} aria-label="Lower weekly goal">
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-20 px-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted">{goal} / week</span>
        <button className="btn btn-ghost btn-sm !p-1.5" onClick={() => change(1)} aria-label="Raise weekly goal">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
