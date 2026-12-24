import { expect, it, vi } from 'vitest';
import { prepareProposalEntry } from './useProposalMedia';
import { proposalRecapIds } from '@/components/our-story/proposalChapter';

const resolve = (id: string) => ({
  src: `/${id}/display`,
  filmSrc: `/${id}/film`,
  width: 800,
  height: 600,
});
const entry = 'c06-p01-proposal.recap.1';

it('prepares the initial display window and all low-priority strips before a finale entry', async () => {
  const ready = Promise.withResolvers<boolean>();
  const media = {
    update: vi.fn(),
    ready: vi.fn(() => ready.promise),
    clear: vi.fn(),
  };
  const preload = vi.fn<(src: string, priority?: 'low') => Promise<void>>(
    async () => {},
  );
  const pending = prepareProposalEntry(
    entry,
    new AbortController().signal,
    media,
    resolve,
    preload,
    false,
  );
  expect(media.update).toHaveBeenCalledWith(
    new Set(proposalRecapIds.slice(0, 12)),
    new Set(proposalRecapIds.slice(0, 2)),
  );
  expect(media.ready).toHaveBeenCalledTimes(12);
  expect(preload.mock.calls.slice(0, 16).map(([src]) => src)).toEqual(
    proposalRecapIds.slice(12, 28).map((id) => `/${id}/display`),
  );
  expect(preload.mock.calls.slice(16)).toHaveLength(55);
  expect(
    preload.mock.calls.slice(16).every(([, priority]) => priority === 'low'),
  ).toBe(true);
  let settled = false;
  void pending?.then(() => {
    settled = true;
  });
  await Promise.resolve();
  expect(settled).toBe(false);
  ready.resolve(true);
  await pending;
  expect(settled).toBe(true);
});

it('does not request strips in reduced motion or prepare unrelated destinations', async () => {
  const media = {
    update: vi.fn(),
    ready: vi.fn(async () => true),
    clear: vi.fn(),
  };
  const preload = vi.fn<(src: string, priority?: 'low') => Promise<void>>(
    async () => {},
  );
  const signal = new AbortController().signal;
  expect(
    prepareProposalEntry('c01.note', signal, media, resolve, preload, false),
  ).toBeUndefined();
  await prepareProposalEntry(entry, signal, media, resolve, preload, true);
  expect(preload).not.toHaveBeenCalled();
  expect(media.ready).toHaveBeenCalledTimes(5);
});
