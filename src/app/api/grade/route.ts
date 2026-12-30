import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  type CurrentAffairsExample,
  type RoastLevel,
  type SearchSource,
  type WritingGradeReport,
} from "@/types/writing";
import {
  buildCurrentAffairsSearchPrompt,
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
  enableWebSearch?: boolean;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (
    firstBracket !== -1 &&
    (firstBrace === -1 || firstBracket < firstBrace) &&
    lastBracket > firstBracket
  ) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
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
    // Try cleaning trailing commas common in LLM JSON output
    try {
      const cleaned = candidate.replace(/,\s*([}\]])/g, "$1");
      return JSON.parse(cleaned) as T;
    } catch {
      return null;
    }
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("TIMEOUT")), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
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
    const enableWebSearch = body.enableWebSearch !== false;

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

    const gradingResponse = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: buildGradingSystemPrompt(roastLevel),
        responseMimeType: "application/json",
        temperature: 0.4,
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
            "AI 回傳嘅評分格式有少少亂（JSON 解析失敗），請再撳一次「批改」或切換去 gemini-4-hydrogen / gemini-3.5-flash-lite。",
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
    };

    // Step 2: Real-time Google Search grounding with strict 15s timeout guard
    // so Vercel never returns a plain-text/HTML 504 timeout page.
    const paragraphsNeedingSearch = report.paragraphFeedback
      .filter((p) => p.searchQuery && p.searchQuery.trim().length > 2)
      .slice(0, 3)
      .map((p) => ({
        paragraphIndex: p.paragraphIndex,
        role: p.role,
        ideaRoast: p.ideaRoast,
        searchQuery: p.searchQuery!,
      }));

    if (enableWebSearch && paragraphsNeedingSearch.length > 0) {
      try {
        const searchPrompt = buildCurrentAffairsSearchPrompt({
          essayTitle: report.essayTitle,
          paragraphs: paragraphsNeedingSearch,
        });

        const searchResponse = await withTimeout(
          ai.models.generateContent({
            model,
            contents: searchPrompt,
            config: {
              tools: [{ googleSearch: {} }],
              temperature: 0.2,
            },
          }),
          15000
        );

        const searchSources = extractGroundingSources(searchResponse);
        const searchRaw = searchResponse.text ?? "";
        const examples = safeParseJson<
          Array<CurrentAffairsExample & { paragraphIndex: number }>
        >(searchRaw);

        if (Array.isArray(examples) && examples.length > 0) {
          for (const ex of examples) {
            const target = report.paragraphFeedback.find(
              (p) => p.paragraphIndex === ex.paragraphIndex
            );
            if (target) {
              target.currentAffairs = {
                headline: ex.headline,
                summary: ex.summary,
                englishSentence: ex.englishSentence,
                howToConnect: ex.howToConnect,
                sources:
                  Array.isArray(ex.sources) && ex.sources.length > 0
                    ? ex.sources
                    : searchSources.slice(0, 2),
              };
            }
          }
          report.webSearchPowered = true;
          report.webSearchNote =
            searchSources.length > 0
              ? `已透過 Google Search 即時搜尋 ${searchSources.length} 個真實來源`
              : "已透過 Google Search 聯網檢索相關時事例子";
        }
      } catch (searchErr) {
        console.warn("Google Search grounding skipped:", searchErr);
        report.webSearchPowered = false;
        report.webSearchNote =
          "即時 Google Search 聯網搜尋逾時或受模型額度限制，已優先為你顯示完整 DSE 批改報告！";
      }
    }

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
