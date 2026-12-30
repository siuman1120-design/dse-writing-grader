export type RoastLevel = "mild" | "medium" | "nuclear";

export type AppLanguage = "zh-HK" | "en";

export type GeminiModelId = string;

export const DEFAULT_GEMINI_MODEL: GeminiModelId = "gemini-4-hydrogen";

export interface ModelPreset {
  id: string;
  labelZh: string;
  labelEn: string;
}

export const PRESET_GEMINI_MODELS: ModelPreset[] = [
  {
    id: "gemini-4-hydrogen",
    labelZh: "gemini-4-hydrogen（推薦 · 支援聯網搜尋）",
    labelEn: "gemini-4-hydrogen (Recommended · Web Grounding)",
  },
  {
    id: "gemini-3.5-flash-lite",
    labelZh: "gemini-3.5-flash-lite（高免費額度 · 極速）",
    labelEn: "gemini-3.5-flash-lite (High Free Quota · Fast)",
  },
  {
    id: "gemini-3.8-flash",
    labelZh: "gemini-3.8-flash（平衡版 · 支援搜尋）",
    labelEn: "gemini-3.8-flash (Balanced · Web Search)",
  },
];

export type ErrorCategory =
  | "grammar"
  | "chinglish"
  | "tense"
  | "vocab"
  | "punctuation"
  | "awkward"
  | "logic";

export type ErrorSeverity = "critical" | "moderate" | "polish";

export interface SentenceHighlight {
  id: string;
  exactQuote: string;
  paragraphIndex: number; // 0-indexed paragraph number
  category: ErrorCategory;
  severity: ErrorSeverity;
  issueLabel: string;
  explanation: string; // Humorous Cantonese explanation
  corrected: string; // Natural Level 5** replacement
  patternTip: string; // Short grammar/style takeaway rule
}

export type LogicVerdict = "solid" | "weak" | "fallacy" | "vague" | "offtopic";

export interface SearchSource {
  title: string;
  url: string;
}

export interface CurrentAffairsExample {
  headline: string;
  summary: string; // Humorous/clear Cantonese summary of the real-world event
  englishSentence: string; // Ready-to-insert English sentence for the student's paragraph
  howToConnect: string; // How this strengthens the student's argument
  sources: SearchSource[];
}

export interface ParagraphFeedback {
  paragraphIndex: number;
  role: string; // e.g. "引言 (Introduction)", "論點段 1 (Body 1)"
  logicVerdict: LogicVerdict;
  logicVerdictLabel: string; // e.g. "滑坡謬誤", "例子空泛"
  ideaRoast: string; // Humorous Cantonese comment on ideas/logic
  organizationNote: string; // Comment on topic sentence, coherence, transitions
  searchQuery?: string; // Query used for real-time Google Search grounding
  currentAffairs?: CurrentAffairsExample;
}

export interface UrgentGrammarPoint {
  rank: 1 | 2 | 3;
  id: string;
  title: string; // Bilingual e.g. "Subject-Verb Agreement (主謂不一致)"
  urgencyReason: string; // Cantonese: why this is killing their Language score
  errorCount: number;
  formulaCorrect: string; // e.g. "Singular subject + verb(-s/-es)"
  formulaTrap: string; // e.g. "Student plays? No, 'Students plays'"
  cantoneseLesson: string; // Clear, funny teaching explanation
  essayExamples: {
    wrong: string;
    right: string;
    note: string;
  }[];
  practicePrompt: {
    brokenSentence: string;
    hint: string;
    modelAnswer: string;
    whyItWorks: string;
  };
}

export interface ScoreCriterion {
  score: number; // 0-7
  max: 7;
  label: string;
  summary: string; // Humorous Cantonese comment
  strengths: string[];
  weaknesses: string[];
}

export interface WritingGradeReport {
  essayTitle: string;
  textType: string;
  wordCount: number;
  targetWords: number;
  roastLevel: RoastLevel;
  ocrUsed: boolean;
  essayText: string; // Final normalized essay text (from input or OCR)
  overall: {
    total: number; // 0-21
    max: 21;
    estimatedLevel: string; // e.g. "Level 3", "Level 4", "Level 5**"
    headline: string; // Punchy humorous Cantonese verdict headline
    roastSummary: string; // Overall roast paragraph in Cantonese
  };
  scores: {
    content: ScoreCriterion;
    language: ScoreCriterion;
    organization: ScoreCriterion;
  };
  highlights: SentenceHighlight[];
  paragraphFeedback: ParagraphFeedback[];
  top3Grammar: UrgentGrammarPoint[];
  modelParagraphRewrite: {
    targetParagraphIndex: number;
    originalText: string;
    upgradedText: string;
    keyUpgrades: string[];
  };
  webSearchPowered: boolean;
  webSearchNote?: string;
}

export interface RewriteCheckResult {
  passed: boolean;
  score: number; // 0-100
  verdictLabel: string;
  cantoneseFeedback: string;
  remainingIssues: string[];
  polishedVersion: string;
}

export const TEXT_TYPE_OPTIONS = [
  "Argumentative Essay（議論文）",
  "Letter to the Editor（致編輯信）",
  "Article（文章）",
  "Speech（演講辭）",
  "Proposal（建議書）",
  "Report（報告）",
  "Blog Entry / Feature（網誌／專題）",
  "Short Story（故事）",
] as const;

export const ROAST_LEVEL_META: Record<
  RoastLevel,
  { label: string; badge: string; desc: string }
> = {
  mild: {
    label: "微辣",
    badge: "溫柔暗串",
    desc: "阿Sir 仲有耐性，笑笑口提點你錯邊度",
  },
  medium: {
    label: "中辣",
    badge: "毒舌補習名師",
    desc: "港式幽默金句連發，一針見血但零粗口",
  },
  nuclear: {
    label: "特辣",
    badge: "改到懷疑人生",
    desc: "火力全開串醒你啲中式英文同神邏輯（嚴格零粗口）",
  },
};

export const CATEGORY_META: Record<
  ErrorCategory,
  { label: string; colorClass: string; short: string }
> = {
  grammar: { label: "文法錯誤", colorClass: "hl-critical", short: "Grammar" },
  tense: { label: "時態混亂", colorClass: "hl-critical", short: "Tense" },
  chinglish: { label: "中式英文", colorClass: "hl-chinglish", short: "Chinglish" },
  vocab: { label: "用字問題", colorClass: "hl-moderate", short: "Vocab" },
  punctuation: { label: "標點 / 句式", colorClass: "hl-moderate", short: "Punct." },
  awkward: { label: "表達生硬", colorClass: "hl-moderate", short: "Awkward" },
  logic: { label: "邏輯漏洞", colorClass: "hl-logic", short: "Logic" },
};
