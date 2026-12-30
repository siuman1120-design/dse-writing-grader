"use client";

import { Flame } from "lucide-react";
import { ROAST_LEVEL_META, type RoastLevel } from "@/types/writing";

interface RoastLevelSelectorProps {
  value: RoastLevel;
  onChange: (next: RoastLevel) => void;
}

const LEVELS: RoastLevel[] = ["mild", "medium", "nuclear"];

export function RoastLevelSelector({ value, onChange }: RoastLevelSelectorProps) {
  const activeMeta = ROAST_LEVEL_META[value];
  return (
    <div className="roast-box">
      <div className="roast-header">
        <span className="field-label" style={{ marginBottom: 0 }}>
          毒舌評語辣度（嚴格零粗口）
        </span>
        <span className="roast-badge-live">{activeMeta.badge}</span>
      </div>
      <div className="roast-grid" role="radiogroup" aria-label="毒舌辣度">
        {LEVELS.map((lvl, idx) => {
          const meta = ROAST_LEVEL_META[lvl];
          const selected = lvl === value;
          return (
            <button
              key={lvl}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`roast-btn ${selected ? `roast-btn-active roast-${lvl}` : ""}`}
              onClick={() => onChange(lvl)}
            >
              <span className="roast-flames">
                {Array.from({ length: idx + 1 }).map((_, i) => (
                  <Flame key={i} size={13} />
                ))}
              </span>
              <span className="roast-name">{meta.label}</span>
            </button>
          );
        })}
      </div>
      <p className="roast-desc">{activeMeta.desc}</p>
    </div>
  );
}
