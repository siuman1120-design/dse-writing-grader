"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Layers,
  MessageSquareQuote,
  Sparkles,
} from "lucide-react";
import type { LogicVerdict, ParagraphFeedback } from "@/types/writing";

interface IdeaOrgFeedbackViewProps {
  paragraphs: ParagraphFeedback[];
  webSearchPowered: boolean;
  webSearchNote?: string;
}

const VERDICT_CLASS: Record<LogicVerdict, string> = {
  solid: "verdict-solid",
  weak: "verdict-weak",
  fallacy: "verdict-fallacy",
  vague: "verdict-vague",
  offtopic: "verdict-fallacy",
};

export function IdeaOrgFeedbackView({
  paragraphs,
  webSearchPowered,
  webSearchNote,
}: IdeaOrgFeedbackViewProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  async function copySentence(text: string, idx: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="section-stack">
      <div className={`search-status-strip ${webSearchPowered ? "powered" : ""}`}>
        <Globe size={16} className="shrink-0" />
        <span>
          {webSearchNote ||
            (webSearchPowered
              ? "已即時上網搜尋真實時事例子配搭相關段落！"
              : "未啟用或暫未能執行即時聯網搜尋。")}
        </span>
      </div>

      {paragraphs.map((p) => (
        <div key={p.paragraphIndex} className="paper-card para-feedback-card">
          <div className="para-feedback-head">
            <div className="para-role-group">
              <span className="para-big-num">P{p.paragraphIndex + 1}</span>
              <div>
                <h4 className="para-role-title">{p.role}</h4>
                <p className="para-role-sub">Idea 合理度與段落組織分析</p>
              </div>
            </div>
            <span className={`verdict-pill ${VERDICT_CLASS[p.logicVerdict] || "verdict-weak"}`}>
              {p.logicVerdictLabel}
            </span>
          </div>

          <div className="roast-bubble">
            <div className="roast-bubble-label">
              <MessageSquareQuote size={14} />
              紅筆阿Sir 幽默點評 Idea / 邏輯
            </div>
            <p>{p.ideaRoast}</p>
          </div>

          <div className="org-note-box">
            <div className="org-note-label">
              <Layers size={14} />
              Organization 結構與過渡建議
            </div>
            <p>{p.organizationNote}</p>
          </div>

          {p.currentAffairs && (
            <div className="news-card">
              <div className="news-card-head">
                <span className="news-chip">
                  <Globe size={13} />
                  即時聯網時事例子
                </span>
                <span className="news-connect-tag">可直接插落呢段</span>
              </div>

              <h5 className="news-headline">{p.currentAffairs.headline}</h5>
              <p className="news-summary">{p.currentAffairs.summary}</p>

              <div className="english-insert-box">
                <div className="english-insert-top">
                  <span>
                    <Sparkles size={13} /> DSE 5** 級英文示範句（可直接參考引用）
                  </span>
                  <button
                    type="button"
                    className="copy-mini-btn"
                    onClick={() =>
                      copySentence(p.currentAffairs!.englishSentence, p.paragraphIndex)
                    }
                  >
                    {copiedIdx === p.paragraphIndex ? (
                      <>
                        <Check size={12} /> 已複製
                      </>
                    ) : (
                      <>
                        <Copy size={12} /> 複製句子
                      </>
                    )}
                  </button>
                </div>
                <p className="english-insert-text">“{p.currentAffairs.englishSentence}”</p>
              </div>

              <p className="news-how-connect">
                <strong>點駁返你嘅論點：</strong>
                {p.currentAffairs.howToConnect}
              </p>

              {p.currentAffairs.sources?.length > 0 && (
                <div className="news-sources">
                  <span className="sources-label">參考來源：</span>
                  {p.currentAffairs.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="source-link"
                    >
                      <span>{src.title}</span>
                      <ExternalLink size={11} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
