// Shared colour helpers so every screen speaks the same bright visual language.

/** Rainbow cycle (CSS variables so they adapt to light / dark). */
export const RAINBOW = [
  "var(--c-violet)",
  "var(--c-pink)",
  "var(--c-orange)",
  "var(--c-mint)",
  "var(--c-sky)",
  "var(--c-sun)",
] as const;

/** Chip class names that match RAINBOW order-ish, for tags and labels. */
export const CHIP_CYCLE = ["chip-accent", "chip-pink", "chip-orange", "chip-mint", "chip-sky", "chip-sun"] as const;

export function hashStr(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function chipFor(s: string) {
  return CHIP_CYCLE[hashStr(s) % CHIP_CYCLE.length];
}

export function colorFor(s: string) {
  return RAINBOW[hashStr(s) % RAINBOW.length];
}

export const CAT_COLORS: Record<string, string> = {
  Technology: "#6a47ff",
  Business: "#08a566",
  Science: "#0aa5d6",
  Health: "#ff3d6e",
  Politics: "#ff7a1a",
  Culture: "#d62ff0",
  Education: "#2f6bff",
  General: "#7a6fb0",
};

export const CAT_EMOJI: Record<string, string> = {
  Technology: "💻",
  Business: "📈",
  Science: "🔬",
  Health: "🫀",
  Politics: "🏛️",
  Culture: "🎭",
  Education: "🎓",
  General: "📰",
};

export const NOTE_COLORS = ["#e3dcff", "#c7f0ff", "#ffd9ec", "#c9f7e0", "#fff0a8", "#ffdcc2"];
