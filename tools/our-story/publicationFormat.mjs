import { createHash } from 'node:crypto';
import {
  filmDimensions,
  publicationInventory,
} from './publicationInventory.mjs';

export const hashPattern = /^[a-f0-9]{64}$/;
export const sha256 = (bytes) =>
  createHash('sha256').update(bytes).digest('hex');
export const jsonBytes = (value) =>
  Buffer.from(`${JSON.stringify(value, null, 2)}\n`);
export const publicationModes = ['fixture', 'approved'];

export function objectKey(mode, assetId, variant, hash) {
  const prefix =
    mode === 'review'
      ? 'local-review/our-story'
      : mode === 'fixture'
        ? 'fixtures/our-story'
        : 'our-story';
  return `${prefix}/v1/${assetId}/${variant}/${hash}.webp`;
}

export function manifestEntryFromHash(
  mode,
  assetId,
  variant,
  dimensions,
  bytes,
  hash,
) {
  return {
    assetId,
    variant,
    ...dimensions,
    contentType: 'image/webp',
    bytes,
    objectKey: objectKey(mode, assetId, variant, hash),
    sha256: hash,
    etag: `"sha256-${hash}"`,
  };
}

export function createManifest(mode, entries) {
  const payload = { schemaVersion: 1, mode, entries };
  return { ...payload, version: sha256(jsonBytes(payload)) };
}

export function expectedPublicationEntries() {
  return publicationInventory.flatMap(({ assetId, width, height, film }) => [
    { assetId, variant: 'display', width, height },
    ...(film
      ? [{ assetId, variant: 'film', ...filmDimensions(width, height) }]
      : []),
  ]);
}

// Validate the full canonical metadata independently of the object store.
// Publication preparation additionally validates every individual WebP.
export function validateManifest(manifest, mode, allowLocalReview = false) {
  const expected = expectedPublicationEntries();
  if (
    (!publicationModes.includes(mode) &&
      !(allowLocalReview && mode === 'review')) ||
    manifest?.mode !== mode ||
    !Array.isArray(manifest.entries) ||
    manifest.entries.length !== expected.length
  ) {
    throw new Error('Invalid publication manifest');
  }
  const displayHashes = new Set();
  const entries = expected.map(({ assetId, variant, width, height }, index) => {
    const entry = manifest.entries[index];
    if (
      !entry ||
      typeof entry.sha256 !== 'string' ||
      entry.sha256.length !== 64 ||
      !hashPattern.test(entry.sha256) ||
      !Number.isSafeInteger(entry.bytes) ||
      entry.bytes <= 0 ||
      (variant === 'display' && displayHashes.has(entry.sha256))
    ) {
      throw new Error('Invalid publication entry');
    }
    if (variant === 'display') displayHashes.add(entry.sha256);
    return manifestEntryFromHash(
      mode,
      assetId,
      variant,
      { width, height },
      entry.bytes,
      entry.sha256,
    );
  });
  const verified = createManifest(mode, entries);
  if (JSON.stringify(verified) !== JSON.stringify(manifest))
    throw new Error('Publication manifest mismatch');
  return verified;
}
