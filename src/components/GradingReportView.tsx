"use client";

import { useState } from "react";
import {
  BookOpenCheck,
  Check,
  Copy,
  Eye,
  Globe,
  Printer,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { WritingGradeReport } from "@/types/writing";
import { HighlightedEssayView } from "./HighlightedEssayView";
import { IdeaOrgFeedbackView } from "./IdeaOrgFeedbackView";
import { GrammarCoachView } from "./GrammarCoachView";

interface GradingReportViewProps {
  report: WritingGradeReport;
  apiKey: string;
  model: string;
  isDemo: boolean;
  onReset: () => void;
}

type ReportTab = "highlights" | "ideas" | "grammar" | "model";

export function GradingReportView({
  report,
  apiKey,
  model,
  isDemo,
  onReset,
}: GradingReportViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>("highlights");
  const [copiedSummary, setCopiedSummary] = useState(false);

  async function copyWhatsAppSummary() {
    const lines = [
      `【紅筆阿Sir · DSE Paper 2 作文批改報告】`,
      `題目：${report.essayTitle}`,
      `預計等級：${report.overall.estimatedLevel}（總分 ${report.overall.total}/${report.overall.max}）`,
      `• Content (C): ${report.scores.content.score}/7`,
      `• Language (L): ${report.scores.language.score}/7`,
      `• Organization (O): ${report.scores.organization.score}/7`,
      ``,
      `一句總評：${report.overall.headline}`,
      `捉出病句錯句：${report.highlights.length} 處`,
      ``,
      `三大急需溫習 Grammar：`,
      ...report.top3Grammar.map((g) => `${g.rank}. ${g.title}（出現 ${g.errorCount} 次）`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="report-wrapper">
      {isDemo && (
        <div className="demo-banner">
          <span>
            ✨ 目前顯示嘅係 <strong>Demo 範例報告</strong>（未扣任何 API 額度）。撳「病句高亮」、「Idea + 時事」、「Top 3 Grammar & 學重寫」即刻試晒全部功能！
          </span>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onReset}>
            <RotateCcw size={13} /> 寫我自己篇文
          </button>
        </div>
      )}

      {/* CLO Scoreboard Header */}
      <div className="scoreboard-card">
        <div className="scoreboard-top">
          <div className="scoreboard-meta">
            <span className="text-type-chip">{report.textType}</span>
            <span className="word-count-chip">{report.wordCount} words</span>
            {report.ocrUsed && <span className="ocr-chip">手寫 OCR 轉錄</span>}
          </div>
          <div className="scoreboard-actions no-print">
            <button type="button" className="icon-btn" onClick={copyWhatsAppSummary}>
              {copiedSummary ? <Check size={14} /> : <Copy size={14} />}
              {copiedSummary ? "已複製" : "複製評語"}
            </button>
            <button type="button" className="icon-btn" onClick={() => window.print()}>
              <Printer size={14} />
              列印 PDF
            </button>
          </div>
        </div>

        <div className="scoreboard-hero">
          <div className="level-stamp">
            <span className="level-stamp-label">DSE 預計</span>
            <span className="level-stamp-value">{report.overall.estimatedLevel}</span>
            <span className="level-stamp-total">
              {report.overall.total} / {report.overall.max}
            </span>
          </div>
          <div className="hero-verdict">
            <h2 className="hero-headline">{report.overall.headline}</h2>
            <p className="hero-summary">{report.overall.roastSummary}</p>
          </div>
        </div>

        {/* C / L / O 3-column breakdown */}
        <div className="clo-grid">
          {(["content", "language", "organization"] as const).map((key) => {
            const item = report.scores[key];
            const pct = Math.round((item.score / item.max) * 100);
            const barClass =
              item.score >= 5 ? "bar-good" : item.score >= 4 ? "bar-mid" : "bar-low";
            return (
              <div key={key} className="clo-card">
                <div className="clo-card-top">
                  <span className="clo-label">{item.label}</span>
                  <span className="clo-score">
                    {item.score}
                    <small>/{item.max}</small>
                  </span>
                </div>
                <div className="clo-bar-track">
                  <div className={`clo-bar-fill ${barClass}`} style={{ width: `${pct}%` }} />
                </div>
                <p className="clo-summary">{item.summary}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Report Tabs */}
      <div className="report-tabs no-print" role="tablist" aria-label="報告分頁">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "highlights"}
          className={`report-tab ${activeTab === "highlights" ? "active" : ""}`}
          onClick={() => setActiveTab("highlights")}
        >
          <Eye size={16} />
          <span>病句高亮</span>
          <span className="tab-count">{report.highlights.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "ideas"}
          className={`report-tab ${activeTab === "ideas" ? "active" : ""}`}
          onClick={() => setActiveTab("ideas")}
        >
          <Globe size={16} />
          <span>Idea + 時事例子</span>
          <span className="tab-count">{report.paragraphFeedback.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "grammar"}
          className={`report-tab ${activeTab === "grammar" ? "active" : ""}`}
          onClick={() => setActiveTab("grammar")}
        >
          <BookOpenCheck size={16} />
          <span>Top 3 Grammar & 學重寫</span>
          <span className="tab-count">3</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "model"}
          className={`report-tab ${activeTab === "model" ? "active" : ""}`}
          onClick={() => setActiveTab("model")}
        >
          <Sparkles size={16} />
          <span>5** 改寫示範</span>
        </button>
      </div>

      {activeTab === "highlights" && (
        <HighlightedEssayView
          essayText={report.essayText}
          highlights={report.highlights}
          ocrUsed={report.ocrUsed}
        />
      )}

      {activeTab === "ideas" && (
        <IdeaOrgFeedbackView
          paragraphs={report.paragraphFeedback}
          webSearchPowered={report.webSearchPowered}
          webSearchNote={report.webSearchNote}
        />
      )}

      {activeTab === "grammar" && (
        <GrammarCoachView
          top3Grammar={report.top3Grammar}
          roastLevel={report.roastLevel}
          apiKey={apiKey}
          model={model}
          isDemo={isDemo}
        />
      )}

      {activeTab === "model" && (
        <div className="paper-card model-rewrite-card">
          <div className="section-toolbar">
            <div>
              <h3 className="section-title">
                <Sparkles size={18} color="var(--red-pen)" />
                Level 5** 段落升級示範（第 {report.modelParagraphRewrite.targetParagraphIndex + 1} 段）
              </h3>
              <p className="section-subtitle">
                睇下紅筆阿Sir 點將你最弱嗰段重新拋光成考評局讚賞嘅高分寫法！
              </p>
            </div>
          </div>

          <div className="model-compare-grid">
            <div className="model-col model-col-orig">
              <span className="model-col-label">原本段落</span>
              <p>{report.modelParagraphRewrite.originalText}</p>
            </div>
            <div className="model-col model-col-upgraded">
              <span className="model-col-label">Level 5** 示範版</span>
              <p>{report.modelParagraphRewrite.upgradedText}</p>
            </div>
          </div>

          {report.modelParagraphRewrite.keyUpgrades?.length > 0 && (
            <div className="upgrades-list-box">
              <h4>點解呢段可以升到 5**？</h4>
              <ul>
                {report.modelParagraphRewrite.keyUpgrades.map((u, idx) => (
                  <li key={idx}>{u}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
