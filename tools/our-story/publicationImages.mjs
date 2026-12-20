import sharp from 'sharp';
import {
  displayQuality,
  filmQuality,
  filmSize,
} from './publicationInventory.mjs';

// A WebP containing only image data and optional alpha cannot carry EXIF,
// XMP, ICC profiles, animation frames, unknown chunks or trailing payloads.
export function isMetadataFreeWebp(bytes) {
  if (
    bytes.length < 20 ||
    bytes.toString('ascii', 0, 4) !== 'RIFF' ||
    bytes.toString('ascii', 8, 12) !== 'WEBP' ||
    bytes.readUInt32LE(4) !== bytes.length - 8
  )
    return false;

  const allowed = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH']);
  let offset = 12;
  let imageChunks = 0;
  const seen = new Set();
  while (offset + 8 <= bytes.length) {
    const name = bytes.toString('ascii', offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (!allowed.has(name) || seen.has(name)) return false;
    seen.add(name);
    if (name === 'VP8 ' || name === 'VP8L') imageChunks++;
    if (name === 'VP8X' && (size !== 10 || (bytes[offset + 8] & ~0x10) !== 0))
      return false;
    offset += 8 + size + (size % 2);
  }
  return offset === bytes.length && imageChunks === 1;
}

export async function inspectWebp(bytes) {
  if (!isMetadataFreeWebp(bytes))
    throw new Error(
      'WebP contains metadata, unsupported chunks or invalid framing',
    );
  const image = sharp(bytes, { failOn: 'warning' });
  const metadata = await image.metadata();
  if (
    metadata.format !== 'webp' ||
    metadata.pages > 1 ||
    metadata.exif ||
    metadata.xmp ||
    metadata.icc ||
    metadata.iptc
  ) {
    throw new Error('Unexpected image format or metadata');
  }
  // Decode the entire image to catch truncated or corrupt compressed data.
  await image.raw().toBuffer();
  return { width: metadata.width, height: metadata.height };
}

export async function prepareDisplay(bytes, target) {
  const source = sharp(bytes, { failOn: 'warning' });
  const metadata = await source.metadata();
  if (
    !['webp', 'jpeg', 'png'].includes(metadata.format) ||
    metadata.pages > 1
  ) {
    throw new Error('Expected a single cropped WebP, JPEG or PNG');
  }
  const { width, height } = metadata.autoOrient;
  if (
    width < target.width ||
    height < target.height ||
    Math.abs((width / height) * target.height - target.width) > 1
  ) {
    throw new Error(
      `Reviewed crop requires ${target.width}×${target.height}; received oriented ${width}×${height}`,
    );
  }

  // Preserve the approved display WebP byte-for-byte when review dimensions
  // and metadata already meet the publication requirements.
  if (
    width === target.width &&
    height === target.height &&
    !metadata.orientation &&
    isMetadataFreeWebp(bytes)
  ) {
    await inspectWebp(bytes);
    return bytes;
  }

  // At most a one-pixel aspect rounding difference is accepted. No new crop
  // is chosen by the encoder. Source selection and any cropping stay offline.
  const display = await source
    .autoOrient()
    .resize(target.width, target.height, { fit: 'fill' })
    .webp({ quality: displayQuality, effort: 4 })
    .toBuffer();
  await inspectWebp(display);
  return display;
}

export async function prepareFilm(display) {
  return sharp(display)
    .resize(filmSize, filmSize, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: filmQuality })
    .toBuffer();
}
