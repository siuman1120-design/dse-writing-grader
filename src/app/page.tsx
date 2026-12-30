"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  Camera,
  Globe,
  Loader2,
  PenLine,
  Play,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEFAULT_GEMINI_MODEL,
  TEXT_TYPE_OPTIONS,
  type RoastLevel,
  type WritingGradeReport,
} from "@/types/writing";
import { DEMO_ESSAY_TEXT, DEMO_PROMPT, getDemoReport } from "@/lib/demoData";
import {
  processUploadFile,
  stripDataUrlPrefix,
  type UploadedImage,
} from "@/lib/imageUtils";
import { safeFetchJson } from "@/lib/safeFetchJson";
import { RoastLevelSelector } from "@/components/RoastLevelSelector";
import { SettingsModal } from "@/components/SettingsModal";
import { GradingReportView } from "@/components/GradingReportView";

const STORAGE_KEY_API = "redpen_p2_gemini_key";
const STORAGE_KEY_MODEL = "redpen_p2_gemini_model";
const STORAGE_KEY_SEARCH = "redpen_p2_web_search";

export default function HomePage() {
  const [hasServerApiKey, setHasServerApiKey] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(DEFAULT_GEMINI_MODEL);
  const [enableWebSearch, setEnableWebSearch] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [question, setQuestion] = useState("");
  const [textType, setTextType] = useState<string>(TEXT_TYPE_OPTIONS[0]);
  const [targetWords, setTargetWords] = useState(350);
  const [essayText, setEssayText] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [roastLevel, setRoastLevel] = useState<RoastLevel>("medium");

  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<WritingGradeReport | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [grammarLoading, setGrammarLoading] = useState(false);
  const [grammarError, setGrammarError] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;

    const hydrateFromStorage = () => {
      if (!active) return;
      try {
        const savedKey = localStorage.getItem(STORAGE_KEY_API);
        const savedModel = localStorage.getItem(STORAGE_KEY_MODEL);
        const savedSearch = localStorage.getItem(STORAGE_KEY_SEARCH);
        if (savedKey) setApiKey(savedKey);
        if (savedModel) setModel(savedModel);
        if (savedSearch !== null) setEnableWebSearch(savedSearch !== "false");
      } catch {
        // ignore storage errors
      }
    };

    fetch("/api/config")
      .then((r) => safeFetchJson<{ hasServerApiKey?: boolean; defaultModel?: string }>(r))
      .then((data) => {
        if (!active) return;
        hydrateFromStorage();
        if (data?.hasServerApiKey) setHasServerApiKey(true);
        if (data?.defaultModel && !localStorage.getItem(STORAGE_KEY_MODEL)) {
          setModel(data.defaultModel);
        }
      })
      .catch(() => {
        hydrateFromStorage();
      });

    return () => {
      active = false;
    };
  }, []);

  function handleSaveSettings(
    nextKey: string,
    nextModel: string,
    nextWebSearch: boolean
  ) {
    setApiKey(nextKey);
    setModel(nextModel);
    setEnableWebSearch(nextWebSearch);
    try {
      if (nextKey) localStorage.setItem(STORAGE_KEY_API, nextKey);
      else localStorage.removeItem(STORAGE_KEY_API);
      localStorage.setItem(STORAGE_KEY_MODEL, nextModel);
      localStorage.setItem(STORAGE_KEY_SEARCH, String(nextWebSearch));
    } catch {
      // ignore
    }
  }

  async function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError("");
    const added: UploadedImage[] = [];
    for (const file of Array.from(files).slice(0, 6 - images.length)) {
      try {
        const processed = await processUploadFile(file, "zh-HK");
        added.push(processed);
      } catch (err) {
        setError(err instanceof Error ? err.message : "讀取相片失敗。");
      }
    }
    if (added.length > 0) {
      setImages((prev) => [...prev, ...added].slice(0, 6));
    }
  }

  function handleLoadDemo() {
    setError("");
    setQuestion(DEMO_PROMPT);
    setTextType(TEXT_TYPE_OPTIONS[0]);
    setTargetWords(300);
    setEssayText(DEMO_ESSAY_TEXT);
    setImages([]);
    setReport(getDemoReport(roastLevel));
    setIsDemo(true);
  }

  function handleRoastChange(next: RoastLevel) {
    setRoastLevel(next);
    if (isDemo && report) {
      setReport(getDemoReport(next));
    }
  }

  async function handleSubmit() {
    setError("");
    if (!essayText.trim() && images.length === 0) {
      setError("請先輸入／貼上英文作文，或者上載手寫作文相片！");
      return;
    }

    if (!apiKey.trim() && !hasServerApiKey) {
      setSettingsOpen(true);
      setError("未設定 GEMINI_API_KEY！請喺設定入面貼上免費 Key，或撳「載入 Demo 試玩」。");
      return;
    }

    setLoading(true);
    setIsDemo(false);
    setLoadingStage(
      images.length > 0
        ? "阿Sir 睇緊你啲手寫字 + 評緊 DSE CLO…"
        : "阿Sir 揸緊支紅筆逐句捉病句 + 評 CLO…"
    );

    const timer = setTimeout(() => {
      if (enableWebSearch) {
        setLoadingStage("即時上 Google Search 搵緊最新時事例子配搭你嘅論點…");
      }
    }, 6500);

    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          textType,
          targetWords,
          essayText,
          images: images.map((img) => ({
            base64: stripDataUrlPrefix(img.dataUrl),
            mimeType: img.mimeType,
          })),
          roastLevel,
          apiKey: apiKey.trim() || undefined,
          model,
        }),
      });

      const data = await safeFetchJson<{ report?: WritingGradeReport; error?: string }>(res);
      if (!res.ok || !data.report) {
        throw new Error(data.error || "批改失敗，請檢查 API Key 或網絡。");
      }

      const initialReport = data.report;
      const targets = initialReport.paragraphFeedback
        .filter((p) => p.searchQuery?.trim())
        .slice(0, 3)
        .map((p) => ({
          paragraphIndex: p.paragraphIndex,
          role: p.role,
          ideaRoast: p.ideaRoast,
          searchQuery: p.searchQuery!,
        }));

      setReport({
        ...initialReport,
        webSearchPowered: false,
        webSearchNote:
          enableWebSearch && targets.length > 0
            ? "正在背景即時上 Google Search 搜尋相關時事例子配搭你嘅段落…"
            : undefined,
      });
      setIsDemo(false);
      setGrammarLoading(true);
      setGrammarError("");

      // Parallel background call #1: Top 3 Grammar Coach + Level 5** paragraph rewrite
      fetch("/api/grammar-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          essayText: initialReport.essayText,
          highlights: initialReport.highlights,
          roastLevel,
          apiKey: apiKey.trim() || undefined,
          model,
        }),
      })
        .then((gr) =>
          safeFetchJson<{
            top3Grammar?: WritingGradeReport["top3Grammar"];
            modelParagraphRewrite?: WritingGradeReport["modelParagraphRewrite"] | null;
            error?: string;
          }>(gr)
        )
        .then((grammarData) => {
          if (grammarData.error) {
            setGrammarError(grammarData.error);
          }
          setReport((prev) => {
            if (!prev || prev.essayText !== initialReport.essayText) return prev;
            return {
              ...prev,
              top3Grammar: grammarData.top3Grammar ?? prev.top3Grammar,
              modelParagraphRewrite:
                grammarData.modelParagraphRewrite || prev.modelParagraphRewrite,
            };
          });
        })
        .catch((gErr) => {
          setGrammarError(
            gErr instanceof Error ? gErr.message : "產生 Grammar 教學包逾時，請稍後再試。"
          );
        })
        .finally(() => {
          setGrammarLoading(false);
        });

      // Parallel background call #2: Real-time Google Search current-affairs examples
      if (enableWebSearch && targets.length > 0) {
        fetch("/api/search-examples", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            essayTitle: initialReport.essayTitle,
            paragraphs: targets,
            apiKey: apiKey.trim() || undefined,
            model,
          }),
        })
          .then((sr) =>
            safeFetchJson<{
              examples?: Array<{
                paragraphIndex: number;
                headline: string;
                summary: string;
                englishSentence: string;
                howToConnect: string;
                sources: { title: string; url: string }[];
              }>;
              note?: string;
            }>(sr)
          )
          .then((searchData) => {
            const examples = searchData.examples ?? [];
            setReport((prev) => {
              if (!prev || prev.essayText !== initialReport.essayText) return prev;
              const nextParagraphs = prev.paragraphFeedback.map((p) => {
                const match = examples.find((ex) => ex.paragraphIndex === p.paragraphIndex);
                if (!match) return p;
                return {
                  ...p,
                  currentAffairs: {
                    headline: match.headline,
                    summary: match.summary,
                    englishSentence: match.englishSentence,
                    howToConnect: match.howToConnect,
                    sources: match.sources ?? [],
                  },
                };
              });
              return {
                ...prev,
                paragraphFeedback: nextParagraphs,
                webSearchPowered: examples.length > 0,
                webSearchNote: searchData.note,
              };
            });
          })
          .catch(() => {
            setReport((prev) => {
              if (!prev || prev.essayText !== initialReport.essayText) return prev;
              return {
                ...prev,
                webSearchPowered: false,
                webSearchNote:
                  "即時 Google Search 聯網搜尋逾時，但完整 DSE 批改報告已準備好！",
              };
            });
          });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "批改時發生未知錯誤。");
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setLoadingStage("");
    }
  }

  function handleResetToEditor() {
    setReport(null);
    setIsDemo(false);
    setError("");
  }

  const wordCount = essayText.trim()
    ? essayText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="app-shell">
      <header className="top-bar no-print">
        <div className="top-bar-inner">
          <div className="brand">
            <img src="/icon-192.png" alt="紅筆阿Sir" className="brand-icon" />
            <div className="brand-text">
              <h1>紅筆阿Sir · DSE Paper 2</h1>
              <p>CLO 即時批改 · 病句高亮 · 幽默廣東話 · 即時時事 · 互動重寫</p>
            </div>
          </div>

          <div className="top-actions">
            <button
              type="button"
              className="icon-btn icon-btn-accent"
              onClick={handleLoadDemo}
            >
              <Play size={14} />
              <span>Demo 試玩</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings size={15} />
              <span>設定</span>
              <span
                className={`key-dot ${apiKey || hasServerApiKey ? "ready" : "missing"}`}
                title={apiKey || hasServerApiKey ? "API Key 已就緒" : "尚未設定 API Key"}
              />
            </button>
          </div>
        </div>
      </header>

      <main className="page-shell">
        <section className="intro-strip no-print">
          <div className="intro-copy">
            <h2>交完文即時睇 DSE CLO 分數、捉晒所有病句，兼教到你識寫返啱！</h2>
            <p>
              貼上作文或影手寫稿，阿Sir 會用幽默廣東話串醒你唔合理嘅論點、即時上網搵真實時事例子，再列出 3 個最急需溫習嘅 Grammar 同互動重寫練習。
            </p>
          </div>
          <div className="intro-badges">
            <span className="feature-chip">
              <PenLine size={13} /> 病句逐句高亮
            </span>
            <span className="feature-chip">
              <Globe size={13} /> Google Search 時事
            </span>
            <span className="feature-chip">
              <BookOpenCheck size={13} /> Top 3 Grammar 重寫
            </span>
          </div>
        </section>

        <div className="workspace-grid">
          {/* Left Column: Essay Input & Controls */}
          <section className="left-column no-print">
            <div className="paper-card">
              <div className="card-header">
                <div className="card-title-group">
                  <span className="step-badge step-badge-required">1</span>
                  <div>
                    <h3 className="card-title">貼上英文作文 或 影低手寫稿</h3>
                    <p className="card-subtitle">支援直接打字、貼上文字，或手機影最多 6 頁</p>
                  </div>
                </div>
                <span className="word-counter-pill">{wordCount} words</span>
              </div>

              <textarea
                className="essay-input"
                rows={10}
                placeholder="Paste your HKDSE Paper 2 essay here... (or upload photos below)"
                value={essayText}
                onChange={(e) => setEssayText(e.target.value)}
              />

              <div className="upload-actions">
                <button
                  type="button"
                  className="upload-btn upload-btn-camera"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera size={16} />
                  影手寫稿
                </button>
                <button
                  type="button"
                  className="upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} />
                  上載相片 / PDF
                </button>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  className="hidden-input"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  className="hidden-input"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
              </div>

              {images.length > 0 && (
                <div className="thumb-grid">
                  {images.map((img, idx) => (
                    <div key={img.id} className="thumb-item">
                      {img.mimeType === "application/pdf" ? (
                        <div className="thumb-pdf-box">PDF · {img.name}</div>
                      ) : (
                        <img src={img.dataUrl} alt={`第 ${idx + 1} 頁`} />
                      )}
                      <span className="thumb-page-label">P{idx + 1}</span>
                      <button
                        type="button"
                        className="thumb-remove"
                        onClick={() =>
                          setImages((prev) => prev.filter((item) => item.id !== img.id))
                        }
                        aria-label="移除"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="paper-card">
              <div className="card-header">
                <div className="card-title-group">
                  <span className="step-badge">2</span>
                  <div>
                    <h3 className="card-title">題目與文體設定（選填）</h3>
                    <p className="card-subtitle">填埋題目會令 Content 切題度評分更準確</p>
                  </div>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="text-type-select">
                  文體 (Text Type)
                </label>
                <select
                  id="text-type-select"
                  className="field-input"
                  value={textType}
                  onChange={(e) => setTextType(e.target.value)}
                >
                  {TEXT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="prompt-input">
                  作文題目 (Prompt)
                </label>
                <textarea
                  id="prompt-input"
                  className="field-input"
                  rows={2}
                  placeholder="例如：Some people argue that smartphones should be banned in schools..."
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="word-target">
                  目標字數：{targetWords} words
                </label>
                <input
                  id="word-target"
                  type="range"
                  min={180}
                  max={500}
                  step={20}
                  value={targetWords}
                  onChange={(e) => setTargetWords(Number(e.target.value))}
                  className="range-input"
                />
                <div className="range-ticks">
                  <span>Part A (~200)</span>
                  <span>~350</span>
                  <span>Part B (~450)</span>
                </div>
              </div>
            </div>

            <div className="paper-card">
              <div className="card-header">
                <div className="card-title-group">
                  <span className="step-badge">3</span>
                  <div>
                    <h3 className="card-title">揀阿Sir 辣度 & 開始批改</h3>
                  </div>
                </div>
              </div>

              <RoastLevelSelector value={roastLevel} onChange={handleRoastChange} />

              <label className="toggle-row mt-3">
                <input
                  type="checkbox"
                  checked={enableWebSearch}
                  onChange={(e) => setEnableWebSearch(e.target.checked)}
                />
                <div className="toggle-copy">
                  <span className="toggle-title">
                    <Globe size={14} /> 即時上網搵時事例子
                  </span>
                  <span className="toggle-desc">Google Search 聯網搜尋真實數據／新聞配搭段落</span>
                </div>
              </label>

              {error && (
                <div className="inline-error mt-3">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                className="btn-primary submit-btn"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="spin" />
                    <span>{loadingStage || "批改中…"}</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    <span>即刻交俾紅筆阿Sir 批改！</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Right Column: Live Grading Report or Empty Welcome Card */}
          <section className="right-column">
            {report ? (
              <GradingReportView
                report={report}
                apiKey={apiKey}
                model={model}
                isDemo={isDemo}
                grammarLoading={grammarLoading}
                grammarError={grammarError}
                onReset={handleResetToEditor}
              />
            ) : (
              <div className="welcome-card">
                <div className="welcome-stamp">DSE PAPER 2 · CLO</div>
                <h2>準備好俾紅筆阿Sir 睇你篇文未？</h2>
                <p>
                  喺左邊貼上作文或影手寫稿，即刻為你產出完整診斷報告：
                </p>
                <div className="welcome-grid">
                  <div className="welcome-item">
                    <strong>1. DSE CLO 即時評分</strong>
                    <span>Content /7 · Language /7 · Organization /7 · 預計 Level 1–5**</span>
                  </div>
                  <div className="welcome-item">
                    <strong>2. 全文病句錯句高亮</strong>
                    <span>用顏色標晒文法錯、時態錯、中式英文同邏輯漏洞，撳落去即睇改法</span>
                  </div>
                  <div className="welcome-item">
                    <strong>3. 幽默廣東話 + 即時時事</strong>
                    <span>串醒唔合理 argument，並即時上 Google Search 搵真實新聞例子插落嗰段</span>
                  </div>
                  <div className="welcome-item">
                    <strong>4. Top 3 Grammar & 學重寫</strong>
                    <span>診斷 3 個最急需溫習嘅文法，再喺網頁親手重寫交俾 AI 驗收</span>
                  </div>
                </div>
                <div className="welcome-cta">
                  <button type="button" className="btn-primary" onClick={handleLoadDemo}>
                    <Play size={16} />
                    即刻載入 Demo 試玩完整報告
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setSettingsOpen(true)}
                  >
                    <Settings size={15} />
                    設定自己嘅 Gemini API Key
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <SettingsModal
        key={settingsOpen ? "open" : "closed"}
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        hasServerApiKey={hasServerApiKey}
        apiKey={apiKey}
        model={model}
        enableWebSearch={enableWebSearch}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
