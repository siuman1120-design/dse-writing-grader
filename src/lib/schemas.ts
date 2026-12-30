import { Type, type Schema } from "@google/genai";

const SCORE_ITEM_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.INTEGER, description: "HKDSE score from 1 to 7 (0 only if blank)" },
    summary: { type: Type.STRING, description: "Concise humorous Cantonese comment (1-2 sentences)" },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ["score", "summary", "strengths", "weaknesses"],
};

export const CORE_GRADING_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    essayTitle: { type: Type.STRING },
    textType: { type: Type.STRING },
    ocrText: {
      type: Type.STRING,
      description: "Only fill if student uploaded images without typed text. Exact verbatim transcription keeping errors.",
    },
    overall: {
      type: Type.OBJECT,
      properties: {
        estimatedLevel: { type: Type.STRING, description: "e.g. Level 2, Level 3, Level 4, Level 5, Level 5*, Level 5**" },
        headline: { type: Type.STRING, description: "Short punchy humorous Cantonese verdict headline" },
        roastSummary: { type: Type.STRING, description: "2-3 sentence humorous Cantonese overall feedback (no profanity)" },
      },
      required: ["estimatedLevel", "headline", "roastSummary"],
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        content: SCORE_ITEM_SCHEMA,
        language: SCORE_ITEM_SCHEMA,
        organization: SCORE_ITEM_SCHEMA,
      },
      required: ["content", "language", "organization"],
    },
    highlights: {
      type: Type.ARRAY,
      description: "Up to 10-12 most important error/awkward/logic highlights copied verbatim from the essay",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          exactQuote: { type: Type.STRING, description: "EXACT verbatim substring from the student essay" },
          paragraphIndex: { type: Type.INTEGER, description: "0-indexed paragraph index" },
          category: {
            type: Type.STRING,
            enum: ["grammar", "chinglish", "tense", "vocab", "punctuation", "awkward", "logic"],
          },
          severity: {
            type: Type.STRING,
            enum: ["critical", "moderate", "polish"],
          },
          issueLabel: { type: Type.STRING, description: "Short Traditional Chinese label" },
          explanation: { type: Type.STRING, description: "1 concise humorous Cantonese sentence" },
          corrected: { type: Type.STRING, description: "Natural Level 5** rewrite of exactQuote" },
          patternTip: { type: Type.STRING, description: "Short 1-line rule to remember" },
        },
        required: [
          "id",
          "exactQuote",
          "paragraphIndex",
          "category",
          "severity",
          "issueLabel",
          "explanation",
          "corrected",
          "patternTip",
        ],
      },
    },
    paragraphFeedback: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          paragraphIndex: { type: Type.INTEGER },
          role: { type: Type.STRING, description: "e.g. 引言 (Intro), 論點段 1 (Body 1)" },
          logicVerdict: {
            type: Type.STRING,
            enum: ["solid", "weak", "fallacy", "vague", "offtopic"],
          },
          logicVerdictLabel: { type: Type.STRING },
          ideaRoast: { type: Type.STRING, description: "1-2 concise humorous Cantonese sentences on ideas/logic" },
          organizationNote: { type: Type.STRING, description: "1 concise sentence on structure/transitions" },
          searchQuery: { type: Type.STRING, description: "Short English news search query (empty if intro/conclusion doesn't need evidence)" },
        },
        required: [
          "paragraphIndex",
          "role",
          "logicVerdict",
          "logicVerdictLabel",
          "ideaRoast",
          "organizationNote",
        ],
      },
    },
  },
  required: ["essayTitle", "textType", "overall", "scores", "highlights", "paragraphFeedback"],
};

export const GRAMMAR_COACH_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    top3Grammar: {
      type: Type.ARRAY,
      description: "Exactly 3 most urgent grammar weaknesses to review",
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          urgencyReason: { type: Type.STRING },
          errorCount: { type: Type.INTEGER },
          formulaCorrect: { type: Type.STRING },
          formulaTrap: { type: Type.STRING },
          cantoneseLesson: { type: Type.STRING },
          essayExamples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                wrong: { type: Type.STRING },
                right: { type: Type.STRING },
                note: { type: Type.STRING },
              },
              required: ["wrong", "right", "note"],
            },
          },
          practicePrompt: {
            type: Type.OBJECT,
            properties: {
              brokenSentence: { type: Type.STRING },
              hint: { type: Type.STRING },
              modelAnswer: { type: Type.STRING },
              whyItWorks: { type: Type.STRING },
            },
            required: ["brokenSentence", "hint", "modelAnswer", "whyItWorks"],
          },
        },
        required: [
          "rank",
          "id",
          "title",
          "urgencyReason",
          "errorCount",
          "formulaCorrect",
          "formulaTrap",
          "cantoneseLesson",
          "essayExamples",
          "practicePrompt",
        ],
      },
    },
    modelParagraphRewrite: {
      type: Type.OBJECT,
      properties: {
        targetParagraphIndex: { type: Type.INTEGER },
        originalText: { type: Type.STRING },
        upgradedText: { type: Type.STRING },
        keyUpgrades: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ["targetParagraphIndex", "originalText", "upgradedText", "keyUpgrades"],
    },
  },
  required: ["top3Grammar", "modelParagraphRewrite"],
};
