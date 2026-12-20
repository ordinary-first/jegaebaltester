/**
 * Phase 2 운영자 경보용 텔레그램 봇 발송 유틸리티.
 * TELEGRAM_BOT_TOKEN과 TELEGRAM_CHAT_ID가 설정된 경우에만 발송하며,
 * 미설정 상태에서는 조용히 건너뛴다.
 */
export async function sendTelegramAlert(message: string): Promise<{
  sent: boolean;
  reason?: string;
}> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return { sent: false, reason: 'TELEGRAM_NOT_CONFIGURED' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { sent: false, reason: `HTTP_${res.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: 'TELEGRAM_NETWORK_ERROR' };
  } finally {
    clearTimeout(timer);
  }
}
