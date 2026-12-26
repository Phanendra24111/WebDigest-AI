"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ResetButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn !border-bad/40 !text-bad"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Delete ALL workspace data? This cannot be undone.")) return;
        setBusy(true);
        await fetch("/api/reset", { method: "DELETE" });
        setBusy(false);
        router.push("/app");
        router.refresh();
      }}
    >
      <Trash2 className="h-4 w-4" /> Delete all data
    </button>
  );
}
