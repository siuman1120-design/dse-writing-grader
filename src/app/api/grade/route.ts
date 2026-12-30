import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  type RoastLevel,
  type WritingGradeReport,
} from "@/types/writing";
import {
  buildGradingSystemPrompt,
  buildGradingUserPrompt,
} from "@/lib/prompt";

export const maxDuration = 60;

interface UploadedPageInput {
  base64: string;
  mimeType: string;
}

interface GradeRequestBody {
  question?: string;
  textType?: string;
  targetWords?: number;
  essayText?: string;
  images?: UploadedPageInput[];
  roastLevel?: RoastLevel;
  apiKey?: string;
  model?: string;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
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

function estimateLevel(total: number): string {
  if (total >= 19) return "Level 5**";
  if (total >= 17) return "Level 5*";
  if (total >= 15) return "Level 5";
  if (total >= 12) return "Level 4";
  if (total >= 9) return "Level 3";
  if (total >= 6) return "Level 2";
  return "Level 1";
}

export async function POST(req: Request) {
  try {
    let body: GradeRequestBody;
    try {
      body = (await req.json()) as GradeRequestBody;
    } catch {
      return NextResponse.json(
        { error: "請求格式錯誤或檔案太大（Vercel 上限 4.5 MB），請壓縮相片後再試。" },
        { status: 400 }
      );
    }

    const apiKey = body.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "未設定 GEMINI_API_KEY！請喺右上角「設定」輸入你嘅 Google Gemini API Key，或者先撳「載入 Demo 試玩」。",
        },
        { status: 400 }
      );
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

    const roastLevel: RoastLevel = body.roastLevel || "medium";
    const textType = body.textType || "Argumentative Essay（議論文）";
    const targetWords = Number(body.targetWords) || 350;
    const essayTextInput = body.essayText?.trim() || "";
    const images = Array.isArray(body.images) ? body.images : [];

    if (!essayTextInput && images.length === 0) {
      return NextResponse.json(
        { error: "請輸入／貼上作文文字，或者上載手寫作文相片！" },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const userPrompt = buildGradingUserPrompt({
      question: body.question,
      textType,
      targetWords,
      essayText: essayTextInput,
      hasImages: images.length > 0,
    });

    const contents: Array<string | { inlineData: { data: string; mimeType: string } }> = [
      userPrompt,
    ];
    for (const img of images.slice(0, 6)) {
      if (img.base64 && img.mimeType) {
        contents.push({
          inlineData: {
            data: img.base64,
            mimeType: img.mimeType,
          },
        });
      }
    }

    // Step 1 only: Fast CLO grading + highlights + Cantonese feedback + Top 3 Grammar.
    // Google Search current-affairs examples are fetched separately via /api/search-examples
    // so this route never hits Vercel's HTTP 504 timeout.
    // Note: Gemini 3.5+ and Gemini 4 models deprecated temperature/top_p/top_k.
    const gradingResponse = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: buildGradingSystemPrompt(roastLevel),
        responseMimeType: "application/json",
      },
    });

    const rawText = gradingResponse.text ?? "";
    if (!rawText.trim()) {
      return NextResponse.json(
        { error: "Gemini 冇回傳內容，請稍後再試或喺「設定」切換模型。" },
        { status: 502 }
      );
    }

    const parsed = safeParseJson<Partial<WritingGradeReport>>(rawText);
    if (!parsed) {
      return NextResponse.json(
        {
          error:
            "AI 回傳嘅評分格式有少少亂（JSON 解析失敗），請再撳一次「批改」或切換去 gemini-3.5-flash-lite。",
        },
        { status: 502 }
      );
    }

    const finalEssayText = parsed.essayText?.trim() || essayTextInput;
    const computedWordCount = finalEssayText
      ? finalEssayText.split(/\s+/).filter(Boolean).length
      : 0;

    const cScore = Math.max(0, Math.min(7, Number(parsed.scores?.content?.score ?? 0)));
    const lScore = Math.max(0, Math.min(7, Number(parsed.scores?.language?.score ?? 0)));
    const oScore = Math.max(0, Math.min(7, Number(parsed.scores?.organization?.score ?? 0)));
    const total = cScore + lScore + oScore;

    const report: WritingGradeReport = {
      essayTitle: parsed.essayTitle || "DSE Paper 2 Writing",
      textType: parsed.textType || textType,
      wordCount: parsed.wordCount || computedWordCount,
      targetWords,
      roastLevel,
      ocrUsed: Boolean(parsed.ocrUsed || (images.length > 0 && !essayTextInput)),
      essayText: finalEssayText,
      overall: {
        total,
        max: 21,
        estimatedLevel: parsed.overall?.estimatedLevel || estimateLevel(total),
        headline: parsed.overall?.headline || "紅筆阿Sir 已經改完你篇文啦！",
        roastSummary: parsed.overall?.roastSummary || "",
      },
      scores: {
        content: {
          score: cScore,
          max: 7,
          label: "Content (內容)",
          summary: parsed.scores?.content?.summary || "",
          strengths: parsed.scores?.content?.strengths || [],
          weaknesses: parsed.scores?.content?.weaknesses || [],
        },
        language: {
          score: lScore,
          max: 7,
          label: "Language (語言)",
          summary: parsed.scores?.language?.summary || "",
          strengths: parsed.scores?.language?.strengths || [],
          weaknesses: parsed.scores?.language?.weaknesses || [],
        },
        organization: {
          score: oScore,
          max: 7,
          label: "Organization (組織)",
          summary: parsed.scores?.organization?.summary || "",
          strengths: parsed.scores?.organization?.strengths || [],
          weaknesses: parsed.scores?.organization?.weaknesses || [],
        },
      },
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      paragraphFeedback: Array.isArray(parsed.paragraphFeedback)
        ? parsed.paragraphFeedback
        : [],
      top3Grammar: Array.isArray(parsed.top3Grammar) ? parsed.top3Grammar.slice(0, 3) : [],
      modelParagraphRewrite: parsed.modelParagraphRewrite || {
        targetParagraphIndex: 0,
        originalText: finalEssayText.split(/\n\s*\n/)[0] || "",
        upgradedText: "",
        keyUpgrades: [],
      },
      webSearchPowered: false,
      webSearchNote: undefined,
    };

    return NextResponse.json({ report });
  } catch (err) {
    console.error("Grade API error:", err);
    const rawMsg = err instanceof Error ? err.message : String(err);
    const lower = rawMsg.toLowerCase();

    if (lower.includes("429") || lower.includes("quota") || lower.includes("rate limit")) {
      return NextResponse.json(
        {
          error:
            "呢個模型暫時超過免費額度上限，建議喺右上角「設定」轉用免費額度最高嘅 gemini-3.5-flash-lite，或者等一分鐘再試。",
        },
        { status: 429 }
      );
    }

    if (lower.includes("404") || lower.includes("not found") || lower.includes("deprecated")) {
      return NextResponse.json(
        {
          error:
            "所選模型已下架或唔存在，請喺右上角「設定」改選最新免費模型 gemini-4-hydrogen 或 gemini-3.5-flash-lite。",
        },
        { status: 400 }
      );
    }

    if (lower.includes("api_key_invalid") || lower.includes("api key not valid")) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY 無效，請檢查右上角「設定」入面條 Key 有冇貼漏字。" },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: rawMsg || "批改時發生未知錯誤，請檢查 API Key 或網絡連線。" },
      { status: 500 }
    );
  }
}
