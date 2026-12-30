import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  type RoastLevel,
  type SentenceHighlight,
  type UrgentGrammarPoint,
} from "@/types/writing";
import { buildGrammarCoachSystemPrompt } from "@/lib/prompt";
import { GRAMMAR_COACH_SCHEMA } from "@/lib/schemas";

export const maxDuration = 60;

interface GrammarCoachBody {
  essayText: string;
  highlights: SentenceHighlight[];
  roastLevel?: RoastLevel;
  apiKey?: string;
  model?: string;
}

interface GrammarCoachOutput {
  top3Grammar?: UrgentGrammarPoint[];
  modelParagraphRewrite?: {
    targetParagraphIndex: number;
    originalText: string;
    upgradedText: string;
    keyUpgrades: string[];
  };
}

function safeParseJson<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() || trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const first = candidate.indexOf("{");
    const last = candidate.lastIndexOf("}");
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(candidate.slice(first, last + 1).replace(/,\s*([}\]])/g, "$1")) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(req: Request) {
  try {
    let body: GrammarCoachBody;
    try {
      body = (await req.json()) as GrammarCoachBody;
    } catch {
      return NextResponse.json({ error: "請求格式錯誤。" }, { status: 400 });
    }

    const apiKey = body.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: "未設定 GEMINI_API_KEY。" }, { status: 400 });
    }

    const essayText = body.essayText?.trim() || "";
    if (!essayText) {
      return NextResponse.json({ error: "缺少作文原文。" }, { status: 400 });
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

    const highlightsSummary = (body.highlights ?? [])
      .slice(0, 12)
      .map(
        (h) =>
          `- [P${h.paragraphIndex + 1} | ${h.category}] "${h.exactQuote}" -> "${h.corrected}" (${h.issueLabel})`
      )
      .join("\n");

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: `學生作文原文：\n"""\n${essayText}\n"""\n\n已捉出嘅重點錯誤：\n${highlightsSummary || "（無額外標註，請直接分析作文文法弱點）"}`,
      config: {
        systemInstruction: buildGrammarCoachSystemPrompt(body.roastLevel || "medium"),
        responseMimeType: "application/json",
        responseSchema: GRAMMAR_COACH_SCHEMA,
      },
    });

    const parsed = safeParseJson<GrammarCoachOutput>(response.text ?? "");
    if (!parsed) {
      return NextResponse.json(
        { error: "未能產生 Grammar 教學包，請再試一次。" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      top3Grammar: Array.isArray(parsed.top3Grammar) ? parsed.top3Grammar.slice(0, 3) : [],
      modelParagraphRewrite: parsed.modelParagraphRewrite || null,
    });
  } catch (err) {
    console.warn("Grammar coach error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "產生 Grammar 教學包時發生錯誤。" },
      { status: 500 }
    );
  }
}
