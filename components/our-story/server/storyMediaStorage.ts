import 'server-only';

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import {
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider';
import { isLocalStoryDevelopment } from './storyAccess';
import type { StoryMediaEntry, StoryPublication } from './storyMediaManifest';

type StorageMetadata = {
  ContentLength?: number;
  ContentType?: string;
  ChecksumSHA256?: string;
  ServerSideEncryption?: string;
  ContentEncoding?: string;
  ContentDisposition?: string;
  Metadata?: Record<string, string>;
};

function checkMetadata(metadata: StorageMetadata, entry: StoryMediaEntry) {
  if (
    metadata.ContentLength !== entry.bytes ||
    metadata.ContentType !== entry.contentType ||
    metadata.ChecksumSHA256 !==
      Buffer.from(entry.sha256, 'hex').toString('base64') ||
    metadata.ServerSideEncryption !== 'AES256' ||
    metadata.ContentEncoding ||
    metadata.ContentDisposition ||
    Object.keys(metadata.Metadata ?? {}).length
  ) {
    throw new Error('Story media integrity mismatch');
  }
}

const region = 'eu-central-1';
let s3: { role: string; client: S3Client } | undefined;

function productionStorage() {
  const bucket = process.env.OUR_STORY_MEDIA_BUCKET;
  const role = process.env.OUR_STORY_MEDIA_ROLE_ARN;
  if (
    process.env.VERCEL !== '1' ||
    process.env.VERCEL_ENV !== 'production' ||
    !bucket ||
    !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) ||
    !role ||
    !/^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/.test(role)
  ) {
    throw new Error('Story storage unavailable');
  }
  if (!s3 || s3.role !== role) {
    s3 = {
      role,
      client: new S3Client({
        region,
        ignoreConfiguredEndpointUrls: true,
        credentials: awsCredentialsProvider({
          roleArn: role,
          clientConfig: { region, ignoreConfiguredEndpointUrls: true },
        }),
      }),
    };
  }
  return { client: s3.client, bucket, account: role.split(':')[4] };
}

function isLocalStorage(mode: StoryPublication['mode']) {
  return (
    isLocalStoryDevelopment() &&
    ((mode === 'fixture' && process.env.OUR_STORY_LOCAL_FIXTURE === 'true') ||
      (mode === 'review' && process.env.OUR_STORY_LOCAL_REVIEW === 'true'))
  );
}

// Only receives a verified manifest entry after authorization and validation.
export async function readStoryMedia(
  entry: StoryMediaEntry,
  mode: StoryPublication['mode'],
  head: boolean,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array> | null> {
  if (isLocalStorage(mode)) {
    const directory = process.env.OUR_STORY_LOCAL_PUBLICATION_DIR;
    if (!directory || !isAbsolute(directory))
      throw new Error('Local story media unavailable');
    const bytes = await readFile(join(directory, 'objects', entry.objectKey), {
      signal,
    });
    if (
      bytes.length !== entry.bytes ||
      createHash('sha256').update(bytes).digest('hex') !== entry.sha256
    )
      throw new Error('Local story media integrity mismatch');
    return head ? null : new Blob([new Uint8Array(bytes)]).stream();
  }
  const { client, bucket, account } = productionStorage();
  const input = {
    Bucket: bucket,
    Key: entry.objectKey,
    ExpectedBucketOwner: account,
    ChecksumMode: 'ENABLED' as const,
  };
  if (head) {
    const response = await client.send(new HeadObjectCommand(input), {
      abortSignal: signal,
    });
    checkMetadata(response, entry);
    return null;
  }
  const response = await client.send(new GetObjectCommand(input), {
    abortSignal: signal,
  });
  if (!response.Body) throw new Error('Story media body unavailable');
  const body = response.Body.transformToWebStream();
  try {
    checkMetadata(response, entry);
  } catch (error) {
    await body.cancel().catch(() => undefined);
    throw error;
  }
  return body;
}
