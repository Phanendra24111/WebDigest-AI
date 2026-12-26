const baseUrl = () => process.env.PYTHON_AI_SERVICE_URL?.replace(/\/$/, "");

async function post<T>(path: string, body: unknown): Promise<T | null> {
  const base = baseUrl();
  if (!base) return null;
  try {
    const response = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error(`Python AI service ${path} returned ${response.status}:`, detail.slice(0, 500));
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error(`Python AI service ${path} is unavailable:`, error);
    return null;
  }
}

export type PythonExtracted = {
  title: string;
  author: string | null;
  image: string | null;
  publishedAt: string | null;
  domain: string;
  text: string;
  method: "beautifulsoup4" | "webbaseloader";
  url: string;
};

export type PythonSummary = {
  tldr: string;
  bullets: string[];
  takeaways: string[];
  eli5: string;
  questions: string[];
  category?: string;
  keywords?: string[];
};

export type PythonAnswer = { text: string; used: number[] };

export const pythonExtract = (url: string) => post<PythonExtracted>("/extract", { url });
export const pythonSummarize = (body: {
  title: string;
  text: string;
  length: string;
  style: string;
}) => post<PythonSummary>("/summarize", body);
export const pythonAnswer = (body: {
  question: string;
  passages: { n: number; title: string; text: string }[];
  history: { role: string; content: string }[];
}) => post<PythonAnswer>("/answer", body);
