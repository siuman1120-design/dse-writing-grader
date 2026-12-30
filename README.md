# 紅筆阿Sir · HKDSE Paper 2 Writing 即時批改 & 互動教學助手

專為香港中學生而設嘅 **Mobile-First Web App / PWA**。學生打完或影低自己嘅 **HKDSE Paper 2 英文作文**後，由 **Google Gemini API + 即時 Google Search 聯網搜尋**即時提供：

## 核心功能

- **即時 HKDSE Paper 2 CLO 評分**：逐項評 **Content (/7)**、**Language (/7)**、**Organization (/7)**，總分 **/21** 同預計 DSE 等級（Level 1–5\*\*）。
- **互動式高亮所有病句錯句**：喺學生原文直接用顏色標出所有文法錯、中式英文、用字生硬、時態混亂同邏輯漏洞。撳落去即睇錯誤原因、幽默廣東話講解同 Level 5\*\* 改寫版！
- **幽默廣東話 Idea & Organization 毒舌點評**（三級辣度，嚴格零粗口）：
  - `微辣 · 溫柔暗串`
  - `中辣 · 毒舌補習名師`
  - `特辣 · 改到懷疑人生`
  - 逐段捉出唔合理論點（例如滑坡謬誤、以偏概全、冇證據空談）同過渡問題。
- **即時上網搵相關時事例子（Google Search Grounding）**：自動因應每段論點，即時上網搵真實新聞／數據例子，附上**可直接插入段落嘅英文示範句**同**來源連結**。
- **三大急需溫習 Grammar 急救包**：統計今篇文最扣分嘅 **Top 3 文法弱點**，用廣東話講解核心規則、正確公式同常見陷阱。
- **互動「跟阿Sir 學重寫」練習**：學生親手喺網頁重寫自己嘅錯句，即時交俾 AI 驗收批改，真正學識寫返啱！
- **支援文字輸入 & 手寫相片 OCR**：直接貼上作文或用手機影手寫稿自動辨識文字並高亮標註。
- **內置真實感 Demo 範例**：未入 API Key 都可以即時試玩完整批改、高亮、時事搜尋同重寫練習！

## 本地啟動

```bash
npm install
cp .env.example .env.local
# 喺 .env.local 填入你嘅 GEMINI_API_KEY（或留空直接喺網頁右上角「設定」輸入）
npm run dev
```

開啟瀏覽器前往 `http://localhost:3000`。

## 部署去 Vercel

1. 將此專案推上 GitHub Repo。
2. 登入 [Vercel](https://vercel.com/) 匯入該 Repo。
3. 喺 **Project Settings -> Environment Variables** 加入：
   - `GEMINI_API_KEY`：喺 [Google AI Studio](https://aistudio.google.com/apikey) 申請
   - `GEMINI_MODEL`（選填）：預設 `gemini-4-hydrogen`
4. 按 **Deploy** 即可俾學生用手機／電腦直接打開使用。
