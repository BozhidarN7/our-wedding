import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { storageTemplate } from '../../infra/aws/our-story.mjs';
import {
  jsonBytes,
  privateInput,
  privateOutput,
  stageOutput,
  writePrivateFile,
} from './publicationFiles.mjs';
import { publicationModes, verifyPublication } from './publicationManifest.mjs';

const run = promisify(execFile);
const region = 'eu-central-1';

async function syncObjects(
  manifest,
  directory,
  profile,
  account,
  bucket,
  upload,
) {
  if (
    !/^\d{12}$/.test(account) ||
    !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) ||
    !profile
  ) {
    throw new Error(
      'Provide an operator profile, 12-digit account and stack bucket name',
    );
  }
  async function aws(service, command, args = []) {
    const { stdout } = await run(
      'aws',
      [
        service,
        command,
        '--profile',
        profile,
        '--region',
        region,
        '--no-cli-pager',
        '--output',
        'json',
        ...args,
      ],
      { env: { ...process.env, AWS_CLI_AUTO_PROMPT: 'off' } },
    );
    return stdout.trim() ? JSON.parse(stdout) : {};
  }
  const identity = await aws('sts', 'get-caller-identity');
  if (identity.Account !== account)
    throw new Error('Operator account mismatch');
  const target = ['--bucket', bucket, '--expected-bucket-owner', account];
  const location = await aws('s3api', 'get-bucket-location', target);
  const tags = await aws('s3api', 'get-bucket-tagging', target);
  const block = await aws('s3api', 'get-public-access-block', target);
  const ownership = await aws('s3api', 'get-bucket-ownership-controls', target);
  if (
    location.LocationConstraint !== region ||
    !tags.TagSet.some(
      ({ Key, Value }) => Key === 'OurStoryMode' && Value === manifest.mode,
    ) ||
    !tags.TagSet.some(
      ({ Key, Value }) =>
        Key === 'OurStoryManifest' && Value === manifest.version,
    ) ||
    ![
      'BlockPublicAcls',
      'IgnorePublicAcls',
      'BlockPublicPolicy',
      'RestrictPublicBuckets',
    ].every((key) => block.PublicAccessBlockConfiguration[key] === true) ||
    ownership.OwnershipControls.Rules[0]?.ObjectOwnership !==
      'BucketOwnerEnforced'
  ) {
    throw new Error('Bucket configuration or publication identity mismatch');
  }
  for (const entry of manifest.entries) {
    const checksum = Buffer.from(entry.sha256, 'hex').toString('base64');
    const object = [...target, '--key', entry.objectKey];
    if (upload) {
      try {
        await aws('s3api', 'put-object', [
          ...object,
          '--body',
          join(directory, 'objects', entry.objectKey),
          '--content-type',
          entry.contentType,
          '--server-side-encryption',
          'AES256',
          '--checksum-sha256',
          checksum,
          '--if-none-match',
          '*',
        ]);
      } catch (error) {
        // Retry safely against an existing immutable object only. Other failures
        // must be investigated before repeating this command.
        if (!/\(PreconditionFailed\)/.test(error.stderr ?? '')) throw error;
      }
    }
    const head = await aws('s3api', 'head-object', [
      ...object,
      '--checksum-mode',
      'ENABLED',
    ]);
    if (
      head.ChecksumSHA256 !== checksum ||
      head.ContentLength !== entry.bytes ||
      head.ContentType !== entry.contentType ||
      head.ServerSideEncryption !== 'AES256' ||
      Object.keys(head.Metadata ?? {}).length !== 0 ||
      head.ContentEncoding ||
      head.ContentDisposition
    ) {
      throw new Error(
        `Stored object differs from manifest: ${entry.assetId}/${entry.variant}`,
      );
    }
  }
  console.log(
    `Verified ${manifest.entries.length} objects against the ${manifest.mode} manifest.`,
  );
}

const [command, mode, input, ...args] = process.argv.slice(2);
try {
  if (
    !publicationModes.includes(mode) ||
    !input ||
    !(
      (['template', 'manifest'].includes(command) && args.length === 1) ||
      (['upload', 'verify'].includes(command) && args.length === 3)
    )
  ) {
    throw new Error(
      'Usage: storage.mjs template|manifest <fixture|approved> <publication-directory> <new-template-directory> | upload|verify <fixture|approved> <publication-directory> <operator-profile> <account-id> <bucket-name>',
    );
  }
  const directory = await privateInput(input);
  const manifest = await verifyPublication(directory, mode);
  if (command === 'manifest') {
    const destination = await privateOutput(args[0]);
    const packed = gzipSync(jsonBytes(manifest)).toString('base64url');
    if (packed.length > 48000)
      throw new Error('Packed manifest exceeds size budget');
    await stageOutput(destination, (stage) =>
      writePrivateFile(
        join(stage, 'manifest.env'),
        Buffer.from(
          `OUR_STORY_MEDIA_MODE=${manifest.mode}\nOUR_STORY_MEDIA_MANIFEST_VERSION=${manifest.version}\nOUR_STORY_MEDIA_MANIFEST=${packed}\n`,
        ),
      ),
    );
    console.log(`Generated private packed manifest (${packed.length} bytes).`);
  } else if (command === 'template') {
    const destination = await privateOutput(args[0]);
    await stageOutput(destination, (stage) =>
      writePrivateFile(
        join(stage, 'storage.json'),
        jsonBytes(storageTemplate(manifest)),
      ),
    );
    console.log(
      'Generated private CloudFormation template from verified manifest.',
    );
  } else {
    await syncObjects(manifest, directory, ...args, command === 'upload');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
