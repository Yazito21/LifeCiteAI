/** Plain-language hint for the error saved on a failed tracking batch, or null when there is nothing specific to add. */
export function trackingErrorHint(lastError: string | null | undefined): { en: string; zh: string; settings: boolean } | null {
  const text = String(lastError ?? "");
  if (!text) return null;
  if (/PROVIDER_HTTP_40[13]\b|invalidated|invalid api key|incorrect api key|authentication/i.test(text)) {
    return {
      en: "The AI engine rejected the API key, so no category can run until it is replaced. Enter a new key in Settings, then resume.",
      zh: "AI 引擎拒绝了该 API 密钥，在更换之前任何类别都无法运行。请在设置中输入新密钥，然后继续。",
      settings: true,
    };
  }
  if (/PROVIDER_HTTP_402\b|insufficient[_ ]quota|exceeded your current quota|billing|credit/i.test(text)) {
    return {
      en: "The AI engine account has run out of credit or quota. Top it up with the provider, then resume.",
      zh: "AI 引擎账户的额度已用完。请先向服务商充值，然后继续。",
      settings: false,
    };
  }
  if (/PROVIDER_HTTP_429\b|rate limit|too many requests/i.test(text)) {
    return {
      en: "The AI engine is limiting how fast requests can be sent. Wait a few minutes, then resume.",
      zh: "AI 引擎正在限制请求速度。请等待几分钟，然后继续。",
      settings: false,
    };
  }
  return null;
}
