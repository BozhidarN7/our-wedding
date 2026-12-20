import { createHash } from 'node:crypto';
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = await realpath(
  fileURLToPath(new URL('../..', import.meta.url)),
);
export const approvalFile = 'approval.json';
export const manifestFile = 'manifest.json';
export const hashPattern = /^[a-f0-9]{64}$/;
export const sha256 = (bytes) =>
  createHash('sha256').update(bytes).digest('hex');
export const jsonBytes = (value) =>
  Buffer.from(`${JSON.stringify(value, null, 2)}\n`);

function within(root, path) {
  const rel = relative(root, path);
  return (
    rel === '' ||
    (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`))
  );
}

async function checkPrivatePath(path) {
  if (within(repository, path))
    throw new Error(
      'Publication inputs and outputs must be outside the repository',
    );
  for (
    let directory = path;
    directory !== dirname(directory);
    directory = dirname(directory)
  ) {
    try {
      await lstat(join(directory, '.git'));
      throw new Error(
        'Publication inputs and outputs must be outside Git worktrees',
      );
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}

export async function privateInput(path) {
  await checkPrivatePath(resolve(path));
  const absolute = await realpath(path);
  await checkPrivatePath(absolute);
  if (!(await lstat(absolute)).isDirectory())
    throw new Error('Expected a private input directory');
  return absolute;
}

export async function privateOutput(path) {
  const absolute = resolve(path);
  await checkPrivatePath(absolute);
  const parent = await realpath(dirname(absolute));
  const destination = join(parent, absolute.split(sep).at(-1));
  await checkPrivatePath(destination);
  try {
    await lstat(destination);
    throw new Error('Output must be a new directory');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  return destination;
}

export async function regularFile(path) {
  if (!(await lstat(path)).isFile())
    throw new Error('Expected a regular file, without symlinks');
  return readFile(path);
}

export async function readJson(path) {
  return JSON.parse(await regularFile(path));
}

export async function writePrivateFile(path, bytes) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, bytes, { flag: 'wx', mode: 0o600 });
}

// Stage privately alongside the destination. A failed validation or encoding
// cannot leave a partial publication directory at the requested destination.
export async function stageOutput(destination, build) {
  const stage = await mkdtemp(join(dirname(destination), '.our-story-stage-'));
  try {
    const result = await build(stage);
    await rename(stage, destination);
    return result;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

export async function listFiles(directory, prefix = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const name = `${prefix}${entry.name}`;
    if (entry.isDirectory())
      files.push(...(await listFiles(join(directory, entry.name), `${name}/`)));
    else if (entry.isFile()) files.push(name);
    else throw new Error(`Unexpected non-regular entry: ${name}`);
  }
  return files.sort();
}
