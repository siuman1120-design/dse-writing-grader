"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import {
  CATEGORY_META,
  type ErrorCategory,
  type SentenceHighlight,
} from "@/types/writing";

interface HighlightedEssayViewProps {
  essayText: string;
  highlights: SentenceHighlight[];
  ocrUsed: boolean;
}

type FilterKey = "all" | "grammarGroup" | "chinglish" | "logic" | "styleGroup";

interface TextSegment {
  text: string;
  highlight?: SentenceHighlight;
}

function matchesFilter(h: SentenceHighlight, filter: FilterKey): boolean {
  if (filter === "all") return true;
  if (filter === "grammarGroup") return h.category === "grammar" || h.category === "tense";
  if (filter === "chinglish") return h.category === "chinglish";
  if (filter === "logic") return h.category === "logic";
  return h.category === "vocab" || h.category === "punctuation" || h.category === "awkward";
}

function splitParagraphWithHighlights(
  paragraph: string,
  candidates: SentenceHighlight[]
): TextSegment[] {
  if (!candidates.length) return [{ text: paragraph }];

  const matches: Array<{ start: number; end: number; highlight: SentenceHighlight }> = [];
  for (const h of candidates) {
    const q = h.exactQuote?.trim();
    if (!q) continue;
    let idx = paragraph.indexOf(q);
    if (idx === -1) {
      idx = paragraph.toLowerCase().indexOf(q.toLowerCase());
    }
    if (idx !== -1) {
      matches.push({ start: idx, end: idx + q.length, highlight: h });
    }
  }

  matches.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));

  // Resolve overlaps greedily
  const nonOverlapping: typeof matches = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start >= cursor) {
      nonOverlapping.push(m);
      cursor = m.end;
    }
  }

  if (!nonOverlapping.length) return [{ text: paragraph }];

  const segments: TextSegment[] = [];
  let pos = 0;
  for (const m of nonOverlapping) {
    if (m.start > pos) {
      segments.push({ text: paragraph.slice(pos, m.start) });
    }
    segments.push({
      text: paragraph.slice(m.start, m.end),
      highlight: m.highlight,
    });
    pos = m.end;
  }
  if (pos < paragraph.length) {
    segments.push({ text: paragraph.slice(pos) });
  }
  return segments;
}

export function HighlightedEssayView({
  essayText,
  highlights,
  ocrUsed,
}: HighlightedEssayViewProps) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [showCorrectedInline, setShowCorrectedInline] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(highlights[0]?.id ?? null);

  const paragraphs = useMemo(
    () =>
      essayText
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [essayText]
  );

  const filteredHighlights = useMemo(
    () => highlights.filter((h) => matchesFilter(h, filter)),
    [highlights, filter]
  );

  const activeHighlight =
    filteredHighlights.find((h) => h.id === activeId) ||
    highlights.find((h) => h.id === activeId) ||
    filteredHighlights[0] ||
    null;

  const counts = useMemo(() => {
    const c = { all: highlights.length, grammarGroup: 0, chinglish: 0, logic: 0, styleGroup: 0 };
    for (const h of highlights) {
      if (h.category === "grammar" || h.category === "tense") c.grammarGroup++;
      else if (h.category === "chinglish") c.chinglish++;
      else if (h.category === "logic") c.logic++;
      else c.styleGroup++;
    }
    return c;
  }, [highlights]);

  const categoryClass = (cat: ErrorCategory) => CATEGORY_META[cat]?.colorClass || "hl-moderate";

  return (
    <div className="section-stack">
      <div className="paper-card">
        <div className="section-toolbar">
          <div>
            <h3 className="section-title">
              <Eye size={18} color="var(--red-pen)" />
              全文病句／錯句高亮標註（共 {highlights.length} 處）
            </h3>
            <p className="section-subtitle">
              {ocrUsed
                ? "已由手寫相片自動轉錄成文字。撳任何有顏色標記嘅句子即睇阿Sir 講解同改法！"
                : "撳任何有顏色標記嘅句子即睇錯處原因、幽默廣東話講解同 5** 改寫版。"}
            </p>
          </div>
          <button
            type="button"
            className={`icon-btn ${showCorrectedInline ? "icon-btn-accent" : ""}`}
            onClick={() => setShowCorrectedInline((prev) => !prev)}
          >
            <Sparkles size={15} />
            {showCorrectedInline ? "睇返原文錯處" : "一鍵套用改靚版"}
          </button>
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            全部 ({counts.all})
          </button>
          <button
            type="button"
            className={`filter-pill pill-critical ${filter === "grammarGroup" ? "active" : ""}`}
            onClick={() => setFilter("grammarGroup")}
          >
            文法 / 時態 ({counts.grammarGroup})
          </button>
          <button
            type="button"
            className={`filter-pill pill-chinglish ${filter === "chinglish" ? "active" : ""}`}
            onClick={() => setFilter("chinglish")}
          >
            中式英文 ({counts.chinglish})
          </button>
          <button
            type="button"
            className={`filter-pill pill-logic ${filter === "logic" ? "active" : ""}`}
            onClick={() => setFilter("logic")}
          >
            邏輯漏洞 ({counts.logic})
          </button>
          <button
            type="button"
            className={`filter-pill pill-moderate ${filter === "styleGroup" ? "active" : ""}`}
            onClick={() => setFilter("styleGroup")}
          >
            用字 / 表達 ({counts.styleGroup})
          </button>
        </div>

        <div className="essay-sheet">
          {paragraphs.map((para, pIdx) => {
            const paraCandidates = filteredHighlights;
            const segments = splitParagraphWithHighlights(para, paraCandidates);
            return (
              <p key={pIdx} className="essay-para">
                <span className="para-num">P{pIdx + 1}</span>
                {segments.map((seg, sIdx) => {
                  if (!seg.highlight) {
                    return <span key={sIdx}>{seg.text}</span>;
                  }
                  const h = seg.highlight;
                  const isSelected = activeHighlight?.id === h.id;
                  if (showCorrectedInline) {
                    return (
                      <button
                        key={sIdx}
                        type="button"
                        className={`inline-hl inline-hl-fixed ${isSelected ? "selected" : ""}`}
                        onClick={() => setActiveId(h.id)}
                        title={`原文：${h.exactQuote}`}
                      >
                        {h.corrected}
                      </button>
                    );
                  }
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      className={`inline-hl ${categoryClass(h.category)} ${isSelected ? "selected" : ""}`}
                      onClick={() => setActiveId(h.id)}
                    >
                      {seg.text}
                    </button>
                  );
                })}
              </p>
            );
          })}
        </div>

        <div className="hl-legend">
          <span className="legend-item">
            <span className="legend-dot dot-critical" /> 文法／時態嚴重錯
          </span>
          <span className="legend-item">
            <span className="legend-dot dot-chinglish" /> 中式英文
          </span>
          <span className="legend-item">
            <span className="legend-dot dot-moderate" /> 用字／表達生硬
          </span>
          <span className="legend-item">
            <span className="legend-dot dot-logic" /> 邏輯／論點漏洞
          </span>
        </div>
      </div>

      {activeHighlight && (
        <div className="paper-card inspector-card">
          <div className="inspector-header">
            <div className="inspector-badges">
              <span className={`hl-badge ${categoryClass(activeHighlight.category)}`}>
                {CATEGORY_META[activeHighlight.category]?.label || activeHighlight.category}
              </span>
              <span className="issue-label-pill">{activeHighlight.issueLabel}</span>
              <span className="para-tag">第 {activeHighlight.paragraphIndex + 1} 段</span>
            </div>
            <AlertTriangle size={16} color="var(--red-pen)" />
          </div>

          <div className="diff-grid">
            <div className="diff-box diff-wrong">
              <span className="diff-kicker">❌ 原文病句</span>
              <p className="diff-text">{activeHighlight.exactQuote}</p>
            </div>
            <div className="diff-arrow">
              <ArrowRight size={18} />
            </div>
            <div className="diff-box diff-right">
              <span className="diff-kicker">✅ Level 5** 改法</span>
              <p className="diff-text">{activeHighlight.corrected}</p>
            </div>
          </div>

          <p className="inspector-explain">{activeHighlight.explanation}</p>

          <div className="tip-strip">
            <Lightbulb size={15} className="shrink-0" />
            <span>
              <strong>記住心法：</strong>
              {activeHighlight.patternTip}
            </span>
          </div>
        </div>
      )}

      <div className="paper-card">
        <h4 className="subcard-title">
          所有標註清單（{filteredHighlights.length} 條）
        </h4>
        <div className="error-list">
          {filteredHighlights.map((h, i) => {
            const isSelected = activeHighlight?.id === h.id;
            return (
              <button
                key={h.id}
                type="button"
                className={`error-list-row ${isSelected ? "selected" : ""}`}
                onClick={() => setActiveId(h.id)}
              >
                <div className="error-row-top">
                  <span className="error-idx">#{i + 1}</span>
                  <span className={`hl-badge ${categoryClass(h.category)}`}>
                    {h.issueLabel}
                  </span>
                  <span className="para-tag">P{h.paragraphIndex + 1}</span>
                </div>
                <div className="error-row-compare">
                  <span className="strike-text">{h.exactQuote}</span>
                  <ArrowRight size={13} className="shrink-0" />
                  <span className="fixed-text">{h.corrected}</span>
                </div>
              </button>
            );
          })}
          {filteredHighlights.length === 0 && (
            <div className="empty-filter-state">
              <CheckCircle2 size={20} color="var(--pass-green)" />
              <span>呢個分類暫時冇捉到錯句，繼續保持！</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
