import 'server-only';

import { request } from 'node:https';

const DEADLINE_MS = 3_000;
const MAX_RESPONSE_BYTES = 16 * 1024;

export async function sendRsvpTelegramNotification(
  submitterName: string,
  guestCount: number,
) {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production')
    return;

  const {
    RSVP_TELEGRAM_BOT_TOKEN: token,
    RSVP_TELEGRAM_CHAT_ID: chatId,
  } = process.env;
  if (token === undefined && chatId === undefined) return;
  const numericChatId = Number(chatId);
  if (
    !token ||
    !/^[1-9]\d*:[A-Za-z0-9_-]+$/.test(token) ||
    !chatId ||
    !/^-?[1-9]\d*$/.test(chatId) ||
    !Number.isSafeInteger(numericChatId)
  ) {
    console.warn('RSVP Telegram notification configuration is invalid');
    return;
  }

  const singleLineName = submitterName.replace(
    /[\r\n\v\f\u0085\u2028\u2029]+/g,
    ' ',
  );
  const body = JSON.stringify({
    chat_id: numericChatId,
    text: `New RSVP\nSender: ${singleLineName}\nGuests covered: ${guestCount}`,
    link_preview_options: { is_disabled: true },
    protect_content: true,
  });

  let deadline: ReturnType<typeof setTimeout> | undefined;
  const delivered = await new Promise<boolean>((resolve) => {
    // Bypass Next.js fetch tracing: Telegram puts the bot token in the path.
    const req = request(
      {
        hostname: 'api.telegram.org',
        path: `/bot${token}/sendMessage`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (response) => {
        response.once('error', () => resolve(false));
        const status = response.statusCode ?? 0;
        if (status < 200 || status >= 300) {
          resolve(false);
          response.destroy();
          return;
        }

        let size = 0;
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_RESPONSE_BYTES) {
            resolve(false);
            response.destroy();
            return;
          }
          chunks.push(chunk);
        });
        response.once('end', () => {
          try {
            const json = new TextDecoder('utf-8', { fatal: true }).decode(
              Buffer.concat(chunks, size),
            );
            resolve(JSON.parse(json)?.ok === true);
          } catch {
            resolve(false);
          }
        });
      },
    );
    req.once('error', () => resolve(false));
    deadline = setTimeout(() => {
      resolve(false);
      req.destroy();
    }, DEADLINE_MS);
    req.end(body);
  }).catch(() => false);
  clearTimeout(deadline);

  if (!delivered) console.warn('RSVP Telegram notification failed');
}
