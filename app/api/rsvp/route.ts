import { after } from 'next/server';
import { parseRsvpSubmission } from '@/components/rsvp/server/parseRsvpSubmission';
import { saveRsvpSubmission } from '@/components/rsvp/server/rsvpStorage';
import { sendRsvpTelegramNotification } from '@/components/rsvp/server/sendRsvpTelegramNotification';

const MAX_BODY_BYTES = 32 * 1024;

function result(
  status: number,
  code?: 'unavailable' | 'invalid' | 'too_large' | 'origin' | 'conflict',
) {
  return Response.json(code ? { code } : { ok: true }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

function retentionUntil() {
  const cutoff = process.env.RSVP_RETENTION_UNTIL;
  if (!cutoff || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(cutoff))
    return undefined;
  const timestamp = Date.parse(cutoff);
  if (
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString() !== cutoff.replace('Z', '.000Z')
  )
    return undefined;
  return timestamp > Date.now() ? timestamp / 1000 : undefined;
}

export async function POST(request: Request) {
  if (process.env.RSVP_SUBMISSIONS_ENABLED !== 'true')
    return result(503, 'unavailable');
  const expiresAt = retentionUntil();
  if (!expiresAt) return result(503, 'unavailable');

  const origin = process.env.NEXTAUTH_URL;
  const site = URL.parse(origin ?? '');
  if (!site || site.protocol !== 'https:' || site.origin !== origin)
    return result(503, 'unavailable');
  if (
    request.headers.get('origin') !== site.origin ||
    request.headers.get('host') !== site.host
  ) {
    return result(403, 'origin');
  }

  const contentType = request.headers.get('content-type');
  const encoding = request.headers.get('content-encoding');
  if (
    !contentType ||
    !/^application\/json\s*(?:;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(
      contentType,
    ) ||
    (encoding && encoding.toLowerCase() !== 'identity')
  ) {
    return result(415, 'invalid');
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) return result(400, 'invalid');
    if (Number(contentLength) > MAX_BODY_BYTES) return result(413, 'too_large');
  }

  const reader = request.body?.getReader();
  if (!reader) return result(400, 'invalid');

  let payload: unknown;
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let body = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) return result(413, 'too_large');
      body += decoder.decode(value, { stream: true });
    }
    payload = JSON.parse(body + decoder.decode());
  } catch {
    return result(400, 'invalid');
  } finally {
    void reader.cancel().catch(() => {});
  }

  const submission = parseRsvpSubmission(payload);
  if (!submission) return result(400, 'invalid');
  if (expiresAt * 1000 <= Date.now()) return result(503, 'unavailable');

  let outcome;
  try {
    outcome = await saveRsvpSubmission(submission, expiresAt);
  } catch {
    return result(503, 'unavailable');
  }

  if (outcome === 'conflict') return result(409, 'conflict');
  if (outcome === 'created') {
    const { submitterName, guests } = submission;
    const guestCount = guests.length;
    try {
      after(async () => {
        try {
          await sendRsvpTelegramNotification(submitterName, guestCount);
        } catch {
          console.warn('RSVP Telegram notification failed');
        }
      });
    } catch {
      console.warn('RSVP Telegram notification could not be scheduled');
    }
  }
  return result(200);
}
