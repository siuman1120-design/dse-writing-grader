"use client";

import { useState } from "react";
import { X, KeyRound, CheckCircle2, AlertCircle, Globe } from "lucide-react";
import {
  DEFAULT_GEMINI_MODEL,
  PRESET_GEMINI_MODELS,
  type GeminiModelId,
} from "@/types/writing";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  hasServerApiKey: boolean;
  apiKey: string;
  model: GeminiModelId;
  enableWebSearch: boolean;
  onSave: (nextApiKey: string, nextModel: GeminiModelId, nextWebSearch: boolean) => void;
}

const CUSTOM_SENTINEL = "__custom__";

export function SettingsModal({
  open,
  onClose,
  hasServerApiKey,
  apiKey,
  model,
  enableWebSearch,
  onSave,
}: SettingsModalProps) {
  const isPreset = PRESET_GEMINI_MODELS.some((m) => m.id === model);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [selectedPreset, setSelectedPreset] = useState<string>(
    isPreset ? model : CUSTOM_SENTINEL
  );
  const [customModel, setCustomModel] = useState<string>(isPreset ? "" : model);
  const [draftWebSearch, setDraftWebSearch] = useState<boolean>(enableWebSearch);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const finalModel =
      selectedPreset === CUSTOM_SENTINEL
        ? customModel.trim() || DEFAULT_GEMINI_MODEL
        : selectedPreset;
    onSave(draftKey.trim(), finalModel, draftWebSearch);
    onClose();
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="settings-modal-title" className="modal-title">
            <KeyRound size={18} color="var(--red-pen)" />
            <span>API 與聯網搜尋設定</span>
          </h3>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={onClose}
            aria-label="關閉設定"
          >
            <X size={16} />
          </button>
        </div>

        <div className={`status-banner ${hasServerApiKey ? "status-ok" : "status-warn"}`}>
          {hasServerApiKey ? (
            <>
              <CheckCircle2 size={16} className="shrink-0" />
              <span>
                伺服器已配置 <code>GEMINI_API_KEY</code>，學生可以直接批改；你亦可在下方輸入自己嘅 Key 覆寫。
              </span>
            </>
          ) : (
            <>
              <AlertCircle size={16} className="shrink-0" />
              <span>
                未偵測到伺服器 <code>GEMINI_API_KEY</code>。請喺下方填入免費 Key，或先撳主頁「載入 Demo 試玩」。
              </span>
            </>
          )}
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="field-group">
            <label htmlFor="gemini-model-select" className="field-label">
              Gemini 模型
            </label>
            <select
              id="gemini-model-select"
              className="field-input"
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
            >
              {PRESET_GEMINI_MODELS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.labelZh}
                </option>
              ))}
              <option value={CUSTOM_SENTINEL}>自訂模型 ID…</option>
            </select>
            {selectedPreset === CUSTOM_SENTINEL && (
              <input
                type="text"
                className="field-input mt-2"
                placeholder="例如：gemini-2.5-pro"
                value={customModel}
                onChange={(e) => setCustomModel(e.target.value)}
              />
            )}
          </div>

          <div className="field-group">
            <label htmlFor="gemini-api-key-input" className="field-label">
              Google Gemini API Key（只會儲存於你部機瀏覽器）
            </label>
            <input
              id="gemini-api-key-input"
              type="password"
              className="field-input"
              placeholder={hasServerApiKey ? "留空則沿用伺服器 Key" : "AIza..."}
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              autoComplete="off"
            />
            <p className="field-hint">
              可到{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                Google AI Studio
              </a>{" "}
              免費申請 Key。
            </p>
          </div>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={draftWebSearch}
              onChange={(e) => setDraftWebSearch(e.target.checked)}
            />
            <div className="toggle-copy">
              <span className="toggle-title">
                <Globe size={15} />
                啟用即時上網搵時事例子（Google Search Grounding）
              </span>
              <span className="toggle-desc">
                自動為每個論點段搜尋真實新聞／數據例子並附來源連結。
              </span>
            </div>
          </label>

          <div className="modal-footer">
            <button type="button" className="icon-btn" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn-primary btn-sm">
              儲存設定
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
