/**
 * Safely parses a fetch Response as JSON.
 * On Safari/iOS WebKit, calling res.json() on a non-JSON body (such as a Vercel
 * 504 timeout HTML page or 413 plain-text error) throws the cryptic error:
 * "SyntaxError: The string did not match the expected pattern."
 */
export async function safeFetchJson<T = Record<string, unknown>>(
  res: Response
): Promise<T> {
  const raw = await res.text();
  if (!raw.trim()) {
    throw new Error(
      `伺服器回傳空白內容（HTTP ${res.status}），請稍後再試或檢查網絡連線。`
    );
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    if (res.status === 504 || res.status === 502) {
      throw new Error(
        `批改逾時（HTTP ${res.status}）！建議先喺「設定」轉用較快嘅 gemini-3.5-flash-lite，或暫時關掉「即時上網搵時事例子」再試。`
      );
    }
    if (res.status === 413) {
      throw new Error(
        "上載相片或檔案太大（HTTP 413），超過 Vercel 單次上限 4.5 MB，請減少頁數或重新壓縮相片。"
      );
    }
    const snippet = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
    throw new Error(
      `伺服器回傳咗非預期格式（HTTP ${res.status}）：${snippet || "請稍後再試。"}`
    );
  }
}
