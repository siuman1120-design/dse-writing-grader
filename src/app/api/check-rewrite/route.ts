import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  type RewriteCheckResult,
  type RoastLevel,
} from "@/types/writing";
import { buildRewriteCheckPrompt } from "@/lib/prompt";
import { getDemoRewriteCheck } from "@/lib/demoData";

interface RewriteRequestBody {
  originalBroken: string;
  grammarTopic: string;
  studentRewrite: string;
  modelAnswer: string;
  roastLevel?: RoastLevel;
  apiKey?: string;
  model?: string;
  isDemo?: boolean;
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
}

function safeParseJson<T>(raw: string): T | null {
  const candidate = extractJsonObject(raw);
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

export async function POST(req: Request) {
  try {
    let body: RewriteRequestBody;
    try {
      body = (await req.json()) as RewriteRequestBody;
    } catch {
      return NextResponse.json(
        { error: "請求格式錯誤，請重新輸入再試。" },
        { status: 400 }
      );
    }

    const studentRewrite = body.studentRewrite?.trim() || "";

    if (!studentRewrite) {
      return NextResponse.json(
        { error: "請先輸入你重寫嘅英文句子！" },
        { status: 400 }
      );
    }

    const apiKey = body.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || body.isDemo) {
      const demoResult = getDemoRewriteCheck(
        studentRewrite,
        body.originalBroken,
        body.modelAnswer
      );
      return NextResponse.json({
        result: demoResult,
        demoMode: !apiKey || Boolean(body.isDemo),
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

    const response = await ai.models.generateContent({
      model,
      contents: `原本病句 (originalBroken): ${body.originalBroken}
目標文法項目 (grammarTopic): ${body.grammarTopic}
學生重寫 (studentRewrite): ${studentRewrite}
參考範本 (modelAnswer): ${body.modelAnswer}`,
      config: {
        systemInstruction: buildRewriteCheckPrompt(body.roastLevel || "medium"),
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const parsed = safeParseJson<RewriteCheckResult>(response.text ?? "");
    if (!parsed) {
      return NextResponse.json(
        { error: "AI 回傳格式有問題，請再撳一次「交俾阿Sir 驗收」。" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      result: {
        passed: Boolean(parsed.passed),
        score: Math.max(0, Math.min(100, Number(parsed.score ?? 70))),
        verdictLabel: parsed.verdictLabel || (parsed.passed ? "過關！" : "再改少少！"),
        cantoneseFeedback: parsed.cantoneseFeedback || "",
        remainingIssues: Array.isArray(parsed.remainingIssues) ? parsed.remainingIssues : [],
        polishedVersion: parsed.polishedVersion || body.modelAnswer,
      },
    });
  } catch (err) {
    console.error("Rewrite check API error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "驗收重寫句子時發生錯誤，請稍後再試。",
      },
      { status: 500 }
    );
  }
}
