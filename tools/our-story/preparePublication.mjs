import { join } from 'node:path';
import sharp from 'sharp';
import {
  approvalFile,
  hashPattern,
  jsonBytes,
  listFiles,
  manifestFile,
  privateInput,
  privateOutput,
  readJson,
  regularFile,
  sha256,
  stageOutput,
  writePrivateFile,
} from './publicationFiles.mjs';
import {
  inspectWebp,
  prepareDisplay,
  prepareFilm,
} from './publicationImages.mjs';
import { publicationInventory } from './publicationInventory.mjs';
import {
  createManifest,
  manifestEntry,
  publicationModes,
  verifyPublication,
} from './publicationManifest.mjs';

async function validateApproval(directory, mode) {
  const approval = await readJson(join(directory, approvalFile));
  if (
    !approval ||
    approval.schemaVersion !== 1 ||
    approval.mode !== mode ||
    !publicationModes.includes(mode) ||
    !Array.isArray(approval.assets)
  ) {
    throw new Error(
      'Approval file must specify schemaVersion 1, the selected mode and assets',
    );
  }
  const required = new Set(publicationInventory.map(({ assetId }) => assetId));
  const entries = new Map();
  const names = new Set([approvalFile]);
  const hashes = new Set();
  const issues = [];
  for (const entry of approval.assets) {
    if (
      !entry ||
      typeof entry.assetId !== 'string' ||
      !required.has(entry.assetId)
    ) {
      issues.push(`Unapproved asset ID: ${entry?.assetId ?? '(missing)'}`);
      continue;
    }
    const id = entry.assetId;
    const validName = ['webp', 'png', 'jpg', 'jpeg'].some(
      (extension) => entry.file === `${id}.${extension}`,
    );
    if (
      !validName ||
      typeof entry.sha256 !== 'string' ||
      entry.sha256.length !== 64 ||
      !hashPattern.test(entry.sha256)
    ) {
      issues.push(`Invalid filename or approved digest: ${id}`);
      continue;
    }
    if (entries.has(id) || names.has(entry.file) || hashes.has(entry.sha256)) {
      issues.push(`Duplicate approval or input bytes: ${id}`);
    }
    entries.set(id, entry);
    names.add(entry.file);
    hashes.add(entry.sha256);
  }
  for (const id of required) {
    if (!entries.has(id)) issues.push(`Missing approval: ${id}`);
  }
  const files = await listFiles(directory);
  for (const name of names) {
    if (!files.includes(name)) issues.push(`Missing input: ${name}`);
  }
  for (const name of files) {
    if (!names.has(name)) issues.push(`Unapproved input: ${name}`);
  }
  if (issues.length) throw new Error(issues.join('\n'));
  return entries;
}

export async function preparePublication(input, output, mode) {
  const directory = await privateInput(input);
  const destination = await privateOutput(output);
  const approved = await validateApproval(directory, mode);
  return stageOutput(destination, async (stage) => {
    const entries = [];
    for (const target of publicationInventory) {
      const { assetId, film } = target;
      try {
        const approval = approved.get(assetId);
        const source = await regularFile(join(directory, approval.file));
        if (sha256(source) !== approval.sha256)
          throw new Error('Input differs from approved bytes');
        const display = await prepareDisplay(source, target);
        const variants = [['display', display]];
        if (film) variants.push(['film', await prepareFilm(display)]);
        for (const [variant, bytes] of variants) {
          const dimensions = await inspectWebp(bytes);
          const entry = manifestEntry(
            mode,
            assetId,
            variant,
            dimensions,
            bytes,
          );
          await writePrivateFile(
            join(stage, 'objects', entry.objectKey),
            bytes,
          );
          entries.push(entry);
        }
      } catch (error) {
        throw new Error(`${assetId}: ${error.message}`);
      }
    }
    const manifest = createManifest(mode, entries);
    await writePrivateFile(join(stage, manifestFile), jsonBytes(manifest));
    return verifyPublication(stage, mode);
  });
}

export async function createFixture(output) {
  const destination = await privateOutput(output);
  await stageOutput(destination, async (stage) => {
    const assets = [];
    for (const { assetId, width, height } of publicationInventory) {
      const fontSize = Math.round(Math.min(width, height) / 10);
      const svg =
        Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <rect width="100%" height="100%" fill="#d9a6ae"/>
        <path d="M0 0 L${width} ${height} M${width} 0 L0 ${height}" stroke="#552f3a" stroke-width="6"/>
        <rect y="35%" width="100%" height="30%" fill="#fffdfb"/>
        <text x="50%" y="48%" font-size="${fontSize}" text-anchor="middle" fill="#552f3a" font-family="sans-serif">FIXTURE</text>
        <text x="50%" y="57%" font-size="${Math.round(fontSize * 0.6)}" text-anchor="middle" fill="#552f3a" font-family="sans-serif">${assetId}</text>
      </svg>`);
      const bytes = await sharp(svg).png().toBuffer();
      const file = `${assetId}.png`;
      await writePrivateFile(join(stage, file), bytes);
      assets.push({ assetId, file, sha256: sha256(bytes) });
    }
    await writePrivateFile(
      join(stage, approvalFile),
      jsonBytes({ schemaVersion: 1, mode: 'fixture', assets }),
    );
  });
}
