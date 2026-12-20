import { join } from 'node:path';
import { inspectWebp } from './publicationImages.mjs';
import {
  filmDimensions,
  publicationInventory,
} from './publicationInventory.mjs';
import {
  hashPattern,
  jsonBytes,
  listFiles,
  manifestFile,
  readJson,
  regularFile,
  sha256,
} from './publicationFiles.mjs';

export const publicationModes = ['fixture', 'approved'];

function objectKey(mode, assetId, variant, hash) {
  const prefix = mode === 'fixture' ? 'fixtures/our-story' : 'our-story';
  return `${prefix}/v1/${assetId}/${variant}/${hash}.webp`;
}

export function manifestEntry(mode, assetId, variant, dimensions, bytes) {
  const hash = sha256(bytes);
  return {
    assetId,
    variant,
    ...dimensions,
    contentType: 'image/webp',
    bytes: bytes.length,
    objectKey: objectKey(mode, assetId, variant, hash),
    sha256: hash,
    etag: `"sha256-${hash}"`,
  };
}

export function createManifest(mode, entries) {
  const payload = { schemaVersion: 1, mode, entries };
  return { ...payload, version: sha256(jsonBytes(payload)) };
}

export function summarize(manifest) {
  const variants = ['display', 'film'].map((variant) => {
    const entries = manifest.entries.filter(
      (entry) => entry.variant === variant,
    );
    return {
      variant,
      count: entries.length,
      bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
      minWidth: Math.min(...entries.map((entry) => entry.width)),
      maxWidth: Math.max(...entries.map((entry) => entry.width)),
      minHeight: Math.min(...entries.map((entry) => entry.height)),
      maxHeight: Math.max(...entries.map((entry) => entry.height)),
    };
  });
  return {
    mode: manifest.mode,
    version: manifest.version,
    variants,
    totalBytes: variants.reduce((sum, variant) => sum + variant.bytes, 0),
  };
}

export async function verifyPublication(directory, expectedMode) {
  const manifest = await readJson(join(directory, manifestFile));
  if (
    !manifest ||
    !publicationModes.includes(manifest.mode) ||
    manifest.mode !== expectedMode ||
    !Array.isArray(manifest.entries)
  ) {
    throw new Error('Invalid manifest mode or entries');
  }
  const expected = publicationInventory.flatMap(
    ({ assetId, width, height, film }) => [
      { assetId, variant: 'display', width, height },
      ...(film
        ? [{ assetId, variant: 'film', ...filmDimensions(width, height) }]
        : []),
    ],
  );
  if (manifest.entries.length !== expected.length) {
    throw new Error('Missing, duplicate or unapproved manifest entries');
  }
  const entries = [];
  const paths = [manifestFile];
  const displayHashes = new Set();
  const actualPaths = await listFiles(directory);
  for (const [index, target] of expected.entries()) {
    const entry = manifest.entries[index];
    if (
      !entry ||
      entry.assetId !== target.assetId ||
      entry.variant !== target.variant ||
      typeof entry.sha256 !== 'string' ||
      entry.sha256.length !== 64 ||
      !hashPattern.test(entry.sha256)
    ) {
      throw new Error(
        `Missing, duplicate or unapproved manifest entry: ${target.assetId}/${target.variant}`,
      );
    }
    // Derive the path from the trusted inventory, mode and validated digest.
    // Never use an arbitrary object key supplied by a manifest.
    const path = `objects/${objectKey(expectedMode, target.assetId, target.variant, entry.sha256)}`;
    if (!actualPaths.includes(path)) {
      throw new Error(
        `Missing publication object: ${target.assetId}/${target.variant}`,
      );
    }
    const bytes = await regularFile(join(directory, path));
    if (target.variant === 'display') {
      const hash = sha256(bytes);
      if (displayHashes.has(hash))
        throw new Error(`Duplicate display bytes: ${target.assetId}`);
      displayHashes.add(hash);
    }
    const dimensions = await inspectWebp(bytes);
    if (
      dimensions.width !== target.width ||
      dimensions.height !== target.height
    ) {
      throw new Error(
        `Unexpected dimensions: ${target.assetId}/${target.variant}`,
      );
    }
    const verifiedEntry = manifestEntry(
      expectedMode,
      target.assetId,
      target.variant,
      dimensions,
      bytes,
    );
    if (JSON.stringify(verifiedEntry) !== JSON.stringify(entry)) {
      throw new Error(
        `Manifest entry mismatch: ${target.assetId}/${target.variant}`,
      );
    }
    entries.push(verifiedEntry);
    paths.push(path);
  }
  const verified = createManifest(expectedMode, entries);
  if (JSON.stringify(verified) !== JSON.stringify(manifest)) {
    throw new Error('Manifest content, version or validator mismatch');
  }
  if (JSON.stringify(paths.sort()) !== JSON.stringify(actualPaths)) {
    throw new Error('Unexpected or missing publication files');
  }
  return verified;
}
