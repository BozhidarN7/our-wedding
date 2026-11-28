// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { saveRsvpSubmission } from '@/components/rsvp/server/rsvpStorage';

vi.mock('server-only', () => ({}));
vi.mock('@/components/rsvp/server/rsvpStorage', () => ({
  saveRsvpSubmission: vi.fn(),
}));

const save = vi.mocked(saveRsvpSubmission);
const origin = 'https://wedding.example';
const cutoff = '2035-01-01T00:00:00Z';
const submission = {
  submissionId: '67ce267f-6a21-4545-b7c4-2b8caa6001ca',
  submitterName: 'Гост',
  guests: [{ name: 'Гост', attendance: 'no' }],
};
const json = JSON.stringify(submission);

function request(body: BodyInit = json, headers: Record<string, string> = {}) {
  const init: RequestInit & { duplex: 'half' } = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: origin,
      Host: 'wedding.example',
      ...headers,
    },
    body,
    duplex: 'half',
  };
  return new Request(`${origin}/api/rsvp`, init);
}

describe('POST /api/rsvp', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-27T19:00:00Z'));
    vi.stubEnv('RSVP_SUBMISSIONS_ENABLED', 'true');
    vi.stubEnv('RSVP_RETENTION_UNTIL', cutoff);
    vi.stubEnv('NEXTAUTH_URL', origin);
    save.mockReset().mockResolvedValue('saved');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('waits for storage and only returns an acknowledgment', async () => {
    const write = Promise.withResolvers<'saved'>();
    save.mockReturnValueOnce(write.promise);
    const response = POST(request());
    const acknowledged = vi.fn();
    void response.then(acknowledged);
    await vi.waitFor(() =>
      expect(save).toHaveBeenCalledWith(submission, Date.parse(cutoff) / 1000),
    );
    expect(acknowledged).not.toHaveBeenCalled();
    write.resolve('saved');
    const result = await response;
    expect(result.status).toBe(200);
    expect(result.headers.get('cache-control')).toBe('no-store');
    expect(await result.json()).toEqual({ ok: true });
  });

  it.each([
    ['RSVP_SUBMISSIONS_ENABLED', 'false'],
    ['RSVP_RETENTION_UNTIL', undefined],
    ['RSVP_RETENTION_UNTIL', '2035-02-30T00:00:00Z'],
    ['RSVP_RETENTION_UNTIL', '2026-11-27T19:00:00Z'],
    ['NEXTAUTH_URL', `${origin}/wrong`],
  ])('fails closed for invalid %s (%s)', async (variable, value) => {
    vi.stubEnv(variable, value);
    const result = await POST(request());
    expect(result.status).toBe(503);
    expect(await result.json()).toEqual({ code: 'unavailable' });
    expect(save).not.toHaveBeenCalled();
  });

  it.each([
    [{ Origin: 'https://elsewhere.example' }, 403, 'origin'],
    [{ Origin: '' }, 403, 'origin'],
    [{ Host: 'alias.example' }, 403, 'origin'],
    [{ 'Content-Type': 'text/plain' }, 415, 'invalid'],
    [{ 'Content-Encoding': 'gzip' }, 415, 'invalid'],
    [{ 'Content-Length': '32769' }, 413, 'too_large'],
  ] as const)(
    'rejects noncanonical or oversized requests %#',
    async (headers, status, code) => {
      const result = await POST(request(json, headers));
      expect(result.status).toBe(status);
      expect(result.headers.has('access-control-allow-origin')).toBe(false);
      expect(await result.json()).toEqual({ code });
      expect(save).not.toHaveBeenCalled();
    },
  );

  it.each(['{', '{}', new Uint8Array([0xff])])(
    'rejects malformed bodies %#',
    async (body) => {
      const result = await POST(request(body));
      expect(result.status).toBe(400);
      expect(await result.json()).toEqual({ code: 'invalid' });
      expect(save).not.toHaveBeenCalled();
    },
  );

  it('bounds streamed bytes without a length header or with an understated length', async () => {
    const headersToTest: Record<string, string>[] = [
      {},
      { 'Content-Length': '1' },
    ];
    for (const headers of headersToTest) {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(json));
          controller.enqueue(new Uint8Array(32 * 1024));
        },
      });
      const result = await POST(request(body, headers));
      expect(result.status).toBe(413);
      expect(await result.json()).toEqual({ code: 'too_large' });
    }
    expect(save).not.toHaveBeenCalled();
  });

  it('decodes UTF-8 across chunks and accepts exactly 32 KiB', async () => {
    const bytes = new TextEncoder().encode(json);
    const split = bytes.findIndex((byte) => byte > 127) + 1;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, split));
        controller.enqueue(bytes.slice(split));
        controller.enqueue(new Uint8Array(32 * 1024 - bytes.length).fill(32));
        controller.close();
      },
    });
    expect((await POST(request(body))).status).toBe(200);
    expect(save).toHaveBeenCalledExactlyOnceWith(
      submission,
      Date.parse(cutoff) / 1000,
    );
  });

  it('does not write if retention expires while a streamed body is read', async () => {
    vi.stubEnv('RSVP_RETENTION_UNTIL', '2026-11-27T19:00:01Z');
    const { readable, writable } = new TransformStream<Uint8Array>();
    const response = POST(request(readable));
    const writer = writable.getWriter();
    await writer.write(new TextEncoder().encode(json));
    vi.setSystemTime(new Date('2026-11-27T19:00:01Z'));
    await writer.close();
    expect((await response).status).toBe(503);
    expect(save).not.toHaveBeenCalled();
  });

  it('only returns safe codes for storage errors and conflicts', async () => {
    save
      .mockRejectedValueOnce(new Error('private storage failure'))
      .mockResolvedValueOnce('conflict');
    const failure = await POST(request());
    expect(failure.status).toBe(503);
    expect(await failure.json()).toEqual({ code: 'unavailable' });
    const conflict = await POST(request());
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({ code: 'conflict' });
  });
});
