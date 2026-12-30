"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Eye,
  Loader2,
  PenLine,
  Send,
  Sparkles,
} from "lucide-react";
import type {
  RewriteCheckResult,
  RoastLevel,
  UrgentGrammarPoint,
} from "@/types/writing";
import { safeFetchJson } from "@/lib/safeFetchJson";

interface GrammarCoachViewProps {
  top3Grammar: UrgentGrammarPoint[];
  roastLevel: RoastLevel;
  apiKey: string;
  model: string;
  isDemo: boolean;
}

export function GrammarCoachView({
  top3Grammar,
  roastLevel,
  apiKey,
  model,
  isDemo,
}: GrammarCoachViewProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, RewriteCheckResult>>({});
  const [showModel, setShowModel] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleCheckRewrite(item: UrgentGrammarPoint) {
    const studentRewrite = (drafts[item.id] ?? "").trim();
    if (!studentRewrite) {
      setErrors((prev) => ({
        ...prev,
        [item.id]: "先喺上面打你改好嘅句子，再撳驗收啦！",
      }));
      return;
    }

    setCheckingId(item.id);
    setErrors((prev) => ({ ...prev, [item.id]: "" }));

    try {
      const res = await fetch("/api/check-rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalBroken: item.practicePrompt.brokenSentence,
          grammarTopic: item.title,
          studentRewrite,
          modelAnswer: item.practicePrompt.modelAnswer,
          roastLevel,
          apiKey,
          model,
          isDemo,
        }),
      });
      const data = await safeFetchJson<{ result?: RewriteCheckResult; error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || "驗收失敗，請再試一次。");
      }
      setResults((prev) => ({ ...prev, [item.id]: data.result as RewriteCheckResult }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [item.id]: err instanceof Error ? err.message : "驗收發生錯誤。",
      }));
    } finally {
      setCheckingId(null);
    }
  }

  return (
    <div className="section-stack">
      <div className="coach-intro-banner">
        <BookOpenCheck size={20} color="var(--red-pen)" className="shrink-0" />
        <div>
          <strong>三大急需溫習 Grammar 急救包 + 跟阿Sir 學重寫</strong>
          <p>
            睇完錯處唔算完！以下 3 個係今篇文最拖低你 Language 分數嘅文法重災區。睇完教學口訣，即刻親手重寫下面條句子，交俾阿Sir 即時驗收！
          </p>
        </div>
      </div>

      {top3Grammar.map((item) => {
        const checkResult = results[item.id];
        const isChecking = checkingId === item.id;
        const modelOpen = Boolean(showModel[item.id]);

        return (
          <div key={item.id} className="paper-card grammar-card">
            <div className="grammar-card-head">
              <div className="grammar-rank-wrap">
                <span className="grammar-rank-badge">TOP {item.rank}</span>
                <div>
                  <h4 className="grammar-title">{item.title}</h4>
                  <span className="grammar-count">
                    今篇出現約 {item.errorCount} 次 · 急需優先溫習
                  </span>
                </div>
              </div>
              {checkResult?.passed && (
                <span className="mastered-pill">
                  <CheckCircle2 size={14} /> 已過關
                </span>
              )}
            </div>

            <p className="grammar-urgency">{item.urgencyReason}</p>

            <div className="formula-grid">
              <div className="formula-box formula-ok">
                <span className="formula-label">✅ 正確公式</span>
                <p>{item.formulaCorrect}</p>
              </div>
              <div className="formula-box formula-trap">
                <span className="formula-label">❌ 常見中伏</span>
                <p>{item.formulaTrap}</p>
              </div>
            </div>

            <div className="lesson-box">
              <span className="lesson-kicker">
                <Sparkles size={14} /> 阿Sir 廣東話速成班
              </span>
              <p>{item.cantoneseLesson}</p>
            </div>

            {item.essayExamples?.length > 0 && (
              <div className="essay-ex-list">
                <span className="sub-label">你篇文入面嘅真實例子：</span>
                {item.essayExamples.map((ex, idx) => (
                  <div key={idx} className="essay-ex-row">
                    <div className="ex-pair">
                      <span className="strike-text">❌ {ex.wrong}</span>
                      <ArrowRight size={14} className="shrink-0" />
                      <span className="fixed-text">✅ {ex.right}</span>
                    </div>
                    <span className="ex-note">{ex.note}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Interactive Rewrite Practice */}
            <div className="practice-box">
              <div className="practice-head">
                <span className="practice-badge">
                  <PenLine size={14} />
                  動手學重寫練習
                </span>
                <span className="practice-hint">提示：{item.practicePrompt.hint}</span>
              </div>

              <div className="broken-sentence-card">
                <span className="broken-kicker">請改正以下病句：</span>
                <p>{item.practicePrompt.brokenSentence}</p>
              </div>

              <textarea
                className="practice-textarea"
                rows={2}
                placeholder="喺度親手打返你改好嘅正確英文句子…"
                value={drafts[item.id] ?? ""}
                onChange={(e) =>
                  setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
              />

              {errors[item.id] && (
                <div className="inline-error">
                  <AlertCircle size={14} /> {errors[item.id]}
                </div>
              )}

              <div className="practice-actions">
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => handleCheckRewrite(item)}
                  disabled={isChecking}
                >
                  {isChecking ? (
                    <>
                      <Loader2 size={15} className="spin" /> 驗收中…
                    </>
                  ) : (
                    <>
                      <Send size={14} /> 交俾阿Sir 驗收
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() =>
                    setShowModel((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                >
                  <Eye size={14} />
                  {modelOpen ? "收起範本" : "偷睇參考範本"}
                </button>
              </div>

              {checkResult && (
                <div
                  className={`rewrite-result ${checkResult.passed ? "result-pass" : "result-retry"}`}
                >
                  <div className="rewrite-result-head">
                    <span className="result-verdict">
                      {checkResult.passed ? (
                        <CheckCircle2 size={17} />
                      ) : (
                        <AlertCircle size={17} />
                      )}
                      {checkResult.verdictLabel}
                    </span>
                    <span className="result-score">{checkResult.score}/100</span>
                  </div>
                  <p className="result-feedback">{checkResult.cantoneseFeedback}</p>
                  {checkResult.remainingIssues.length > 0 && (
                    <ul className="result-issues">
                      {checkResult.remainingIssues.map((issue, idx) => (
                        <li key={idx}>{issue}</li>
                      ))}
                    </ul>
                  )}
                  <div className="result-polished">
                    <span>Level 5** 潤飾參考：</span>
                    <p>{checkResult.polishedVersion}</p>
                  </div>
                </div>
              )}

              {modelOpen && (
                <div className="model-answer-box">
                  <span className="model-answer-kicker">參考標準寫法：</span>
                  <p className="model-answer-text">{item.practicePrompt.modelAnswer}</p>
                  <p className="model-answer-why">
                    <strong>點解咁寫會啱：</strong>
                    {item.practicePrompt.whyItWorks}
                  </p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
