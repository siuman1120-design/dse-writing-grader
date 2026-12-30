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
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace) && lastBracket > firstBracket) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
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
    const body = (await req.json()) as GradeRequestBody;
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

    const model =
      body.model?.trim() || process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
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
      throw new Error("Gemini 冇回傳內容，請稍後再試或檢查 API Key 額度。");
    }

    const parsed = JSON.parse(extractJsonText(rawText)) as Partial<WritingGradeReport>;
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

    // Step 2: Real-time Google Search grounding for paragraph-specific current affairs examples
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

        const searchResponse = await ai.models.generateContent({
          model,
          contents: searchPrompt,
          config: {
            tools: [{ googleSearch: {} }],
            temperature: 0.2,
          },
        });

        const searchSources = extractGroundingSources(searchResponse);
        const searchRaw = searchResponse.text ?? "";
        const searchJson = extractJsonText(searchRaw);
        const examples = JSON.parse(searchJson) as Array<
          CurrentAffairsExample & { paragraphIndex: number }
        >;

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
          "今次所選模型未能完成即時 Google Search 聯網搜尋（可能免費額度限制），但完整批改報告已準備好！";
      }
    }

    return NextResponse.json({ report });
  } catch (err) {
    console.error("Grade API error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "批改時發生未知錯誤，請檢查 API Key 或網絡連線。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
