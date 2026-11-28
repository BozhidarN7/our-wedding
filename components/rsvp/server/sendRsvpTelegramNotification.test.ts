// @vitest-environment node

import { EventEmitter } from 'node:events';
import { IncomingMessage } from 'node:http';
import type { RequestOptions } from 'node:https';
import { Socket } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendRsvpTelegramNotification } from './sendRsvpTelegramNotification';

const httpsRequest = vi.hoisted(() =>
  vi.fn<
    (
      options: RequestOptions,
      callback: (response: IncomingMessage) => void,
    ) => unknown
  >(),
);
vi.mock('server-only', () => ({}));
vi.mock('node:https', () => ({ request: httpsRequest }));

const fakeToken = '123456:fake_test-token';
const fakeChatId = '-1001234567890';
const sender = 'Synthetic *sender* \u0410';
const deliveryWarning = 'RSVP Telegram notification failed';
const configurationWarning =
  'RSVP Telegram notification configuration is invalid';

function respond(status: number) {
  const response = new IncomingMessage(new Socket());
  response.statusCode = status;
  vi.spyOn(response, 'destroy');
  httpsRequest.mock.calls[0][1](response);
  return response;
}

describe('sendRsvpTelegramNotification', () => {
  const client = Object.assign(new EventEmitter(), {
    end: vi.fn<(body: string) => void>(),
    destroy: vi.fn(),
  });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('RSVP_TELEGRAM_BOT_TOKEN', fakeToken);
    vi.stubEnv('RSVP_TELEGRAM_CHAT_ID', fakeChatId);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    client.removeAllListeners();
    client.end.mockReset();
    client.destroy.mockReset();
    httpsRequest.mockReset().mockReturnValue(client);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it.each([fakeChatId, '1234567890'])(
    'posts only the sender and count as protected plain text to Telegram (%s)',
    async (chatId) => {
      vi.stubEnv('RSVP_TELEGRAM_CHAT_ID', chatId);
      const delivery = sendRsvpTelegramNotification(
        `${sender}\r\nGuest\u0085Name\u2028\u2029Test`,
        3,
      );
      const response = respond(200);
      response.emit('data', Buffer.from('{"ok":'));
      response.emit('data', Buffer.from('true}'));
      response.emit('end');
      await delivery;

      const body = client.end.mock.calls[0][0];
      expect(httpsRequest).toHaveBeenCalledExactlyOnceWith(
        {
          hostname: 'api.telegram.org',
          path: `/bot${fakeToken}/sendMessage`,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body),
          },
        },
        expect.any(Function),
      );
      expect(JSON.parse(body)).toEqual({
        chat_id: Number(chatId),
        text: `New RSVP\nSender: ${sender} Guest Name Test\nGuests covered: 3`,
        link_preview_options: { is_disabled: true },
        protect_content: true,
      });
      expect(console.warn).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it.each([
    [undefined, 'production'],
    ['0', 'production'],
    ['1', 'preview'],
    ['1', 'development'],
  ])(
    'does not send outside Vercel Production (%s, %s)',
    async (vercel, env) => {
      vi.stubEnv('VERCEL', vercel);
      vi.stubEnv('VERCEL_ENV', env);
      await sendRsvpTelegramNotification(sender, 1);
      expect(httpsRequest).not.toHaveBeenCalled();
      expect(console.warn).not.toHaveBeenCalled();
    },
  );

  it('is quietly disabled when both variables are absent', async () => {
    vi.stubEnv('RSVP_TELEGRAM_BOT_TOKEN', undefined);
    vi.stubEnv('RSVP_TELEGRAM_CHAT_ID', undefined);
    await sendRsvpTelegramNotification(sender, 1);
    expect(httpsRequest).not.toHaveBeenCalled();
    expect(console.warn).not.toHaveBeenCalled();
  });

  it.each([
    [undefined, fakeChatId],
    [fakeToken, undefined],
    ['', ''],
    ['bad-prefix:fake-token', fakeChatId],
    ['123456:secret/invalid', fakeChatId],
    [fakeToken, '@privatechat'],
    [fakeToken, '-0'],
    [fakeToken, '12.3'],
    [fakeToken, '9007199254740992'],
  ])('skips partial or invalid configuration %#', async (token, chatId) => {
    vi.stubEnv('RSVP_TELEGRAM_BOT_TOKEN', token);
    vi.stubEnv('RSVP_TELEGRAM_CHAT_ID', chatId);
    await sendRsvpTelegramNotification(sender, 1);
    expect(httpsRequest).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(configurationWarning);
  });

  it.each(['connection', 'body'] as const)(
    'enforces the same total deadline during %s',
    async (phase) => {
      const delivery = sendRsvpTelegramNotification(sender, 1);
      await vi.advanceTimersByTimeAsync(2_999);
      if (phase === 'body') respond(200).emit('data', Buffer.from('{"ok":'));
      expect(client.destroy).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await delivery;
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(httpsRequest).toHaveBeenCalledTimes(1);
      expect(console.warn).toHaveBeenCalledExactlyOnceWith(deliveryWarning);
    },
  );

  it.each([302, 429])(
    'rejects HTTP %d without following or retrying',
    async (status) => {
      const delivery = sendRsvpTelegramNotification(sender, 1);
      const response = respond(status);
      await delivery;
      expect(response.destroy).toHaveBeenCalledTimes(1);
      expect(httpsRequest).toHaveBeenCalledTimes(1);
      expect(console.warn).toHaveBeenCalledExactlyOnceWith(deliveryWarning);
    },
  );

  it.each([
    '{"ok":',
    'null',
    '{"ok":"true"}',
    '{"ok":false,"description":"private provider response"}',
  ])('rejects invalid or unsuccessful Telegram responses %#', async (body) => {
    const delivery = sendRsvpTelegramNotification(sender, 1);
    const response = respond(200);
    response.emit('data', Buffer.from(body));
    response.emit('end');
    await delivery;
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(deliveryWarning);
  });

  it('stops reading when the response exceeds the byte limit', async () => {
    const delivery = sendRsvpTelegramNotification(sender, 1);
    const response = respond(200);
    response.emit('data', Buffer.alloc(16 * 1024));
    expect(response.destroy).not.toHaveBeenCalled();
    response.emit('data', Buffer.from('a'));
    await delivery;
    expect(response.destroy).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(deliveryWarning);
  });

  it.each(['request', 'response'] as const)(
    'handles %s transport errors without leaking details',
    async (phase) => {
      const delivery = sendRsvpTelegramNotification(sender, 1);
      const transport = phase === 'request' ? client : respond(200);
      transport.emit('error', new Error(`Private URL with ${fakeToken}`));
      await delivery;
      expect(console.warn).toHaveBeenCalledExactlyOnceWith(deliveryWarning);
      expect(vi.getTimerCount()).toBe(0);
    },
  );
});
