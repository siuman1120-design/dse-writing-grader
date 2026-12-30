import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  type CurrentAffairsExample,
  type SearchSource,
} from "@/types/writing";
import { buildCurrentAffairsSearchPrompt } from "@/lib/prompt";

export const maxDuration = 60;

interface SearchExamplesBody {
  essayTitle: string;
  paragraphs: Array<{
    paragraphIndex: number;
    role: string;
    ideaRoast: string;
    searchQuery: string;
  }>;
  apiKey?: string;
  model?: string;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
  return trimmed;
}

function safeParseJson<T>(raw: string): T | null {
  const candidate = extractJsonText(raw);
  try {
    return JSON.parse(candidate) as T;
  } catch {
    try {
      return JSON.parse(candidate.replace(/,\s*([}\]])/g, "$1")) as T;
    } catch {
      return null;
    }
  }
}

function extractGroundingSources(response: unknown): SearchSource[] {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: SearchSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    sources.push({
      url: uri,
      title: chunk?.web?.title?.trim() || uri,
    });
  }
  return sources;
}

export async function POST(req: Request) {
  try {
    let body: SearchExamplesBody;
    try {
      body = (await req.json()) as SearchExamplesBody;
    } catch {
      return NextResponse.json({ error: "請求格式錯誤。" }, { status: 400 });
    }

    const apiKey = body.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: "未設定 GEMINI_API_KEY。" }, { status: 400 });
    }

    const paragraphs = Array.isArray(body.paragraphs)
      ? body.paragraphs.filter((p) => p.searchQuery?.trim()).slice(0, 3)
      : [];

    if (paragraphs.length === 0) {
      return NextResponse.json({
        examples: [],
        sourcesCount: 0,
        note: "呢篇文暫時無需要額外聯網搜尋嘅段落。",
      });
    }

    const requestedModel =
      body.model?.trim() || process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
    const DEPRECATED_MODELS = new Set([
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-3.5-flash",
    ]);
    const model = DEPRECATED_MODELS.has(requestedModel)
      ? DEFAULT_GEMINI_MODEL
      : requestedModel;

    const ai = new GoogleGenAI({ apiKey });
    const searchPrompt = buildCurrentAffairsSearchPrompt({
      essayTitle: body.essayTitle || "DSE Paper 2 Writing",
      paragraphs,
    });

    // Note: Gemini 3.5+ and Gemini 4 models deprecated temperature/top_p/top_k
    const searchResponse = await ai.models.generateContent({
      model,
      contents: searchPrompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const searchSources = extractGroundingSources(searchResponse);
    const parsed = safeParseJson<
      Array<CurrentAffairsExample & { paragraphIndex: number }>
    >(searchResponse.text ?? "");

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return NextResponse.json({
        examples: [],
        sourcesCount: 0,
        note: "今次聯網搜尋未返到合適嘅時事例子，可再試或切換其他模型。",
      });
    }

    const enriched = parsed.map((ex) => ({
      ...ex,
      sources:
        Array.isArray(ex.sources) && ex.sources.length > 0
          ? ex.sources
          : searchSources.slice(0, 2),
    }));

    return NextResponse.json({
      examples: enriched,
      sourcesCount: searchSources.length,
      note:
        searchSources.length > 0
          ? `已透過 Google Search 即時搜尋 ${searchSources.length} 個真實來源`
          : "已透過 Google Search 聯網檢索相關時事例子",
    });
  } catch (err) {
    console.warn("Search examples error:", err);
    return NextResponse.json({
      examples: [],
      sourcesCount: 0,
      note: "即時 Google Search 聯網搜尋逾時或受模型額度限制，完整 DSE 批改報告不受影響。",
    });
  }
}
