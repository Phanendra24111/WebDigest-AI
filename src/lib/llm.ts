// Thin Gemini client (REST). Every call is optional: callers fall back to the local engine.

export function geminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || undefined;
}

export const hasGemini = () => !!geminiKey();
export const geminiModel = () => process.env.GEMINI_MODEL || "gemini-4-hydrogen";

async function call(prompt: string, system: string | undefined, json: boolean): Promise<string | null> {
  const key = geminiKey();
  if (!key) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel()}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: system ? { parts: [{ text: system }] } : undefined,
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: json ? 0.3 : 0.2,
            ...(json ? { responseMimeType: "application/json" } : {}),
            ...(/2\.5-flash/.test(geminiModel()) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
          },
        }),
        signal: AbortSignal.timeout(60000),
      },
    );
    if (!res.ok) {
      console.error("Gemini error", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? null;
  } catch (e) {
    console.error("Gemini request failed", e);
    return null;
  }
}

export async function geminiText(prompt: string, system?: string) {
  return call(prompt, system, false);
}

export async function geminiJSON<T>(prompt: string, system?: string): Promise<T | null> {
  const out = await call(prompt, system, true);
  if (!out) return null;
  try {
    return JSON.parse(out.replace(/^```json\s*|```$/g, "").trim()) as T;
  } catch {
    return null;
  }
}
