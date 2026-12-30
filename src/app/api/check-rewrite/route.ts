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

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as RewriteRequestBody;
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
      return NextResponse.json({ result: demoResult, demoMode: !apiKey || Boolean(body.isDemo) });
    }

    const model =
      body.model?.trim() || process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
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

    const parsed = JSON.parse(
      extractJsonObject(response.text ?? "{}")
    ) as RewriteCheckResult;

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
