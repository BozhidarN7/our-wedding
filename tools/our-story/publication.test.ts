// @vitest-environment node
import {
  lstat,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFixture, preparePublication } from './preparePublication.mjs';
import { inspectWebp, prepareDisplay } from './publicationImages.mjs';
import { publicationInventory } from './publicationInventory.mjs';
import { verifyPublication } from './publicationManifest.mjs';
import { storageTemplate } from '@/infra/aws/our-story.mjs';
import { chapterPageReview } from '@/prototypes/our-story/chapterPageReview';
import { completeReviewAlbum } from '@/prototypes/our-story/proposalReviewAlbum';
import { proposalRows } from '@/components/our-story/proposalFilm';

it('covers every picture in the complete authored album and every finale strip', () => {
  const ids = chapterPageReview(completeReviewAlbum)
    .assets.filter(({ kind }) => kind !== 'audio')
    .map(({ id }) => id);
  const stripIds = proposalRows.flatMap(({ photos }) => photos);
  expect(publicationInventory.map(({ assetId }) => assetId).sort()).toEqual(
    [...new Set([...ids, ...stripIds])].sort(),
  );
  expect(
    publicationInventory
      .filter(({ film }) => film)
      .map(({ assetId }) => assetId)
      .sort(),
  ).toEqual(stripIds.sort());
  expect(publicationInventory).toHaveLength(95);
  expect(publicationInventory.filter(({ film }) => film)).toHaveLength(53);
});

describe('offline publication', () => {
  let root: string;
  let input: string;
  let output: string;
  let approvalText: string;
  let manifest: Awaited<ReturnType<typeof preparePublication>>;

  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'story-publication-test-'));
    input = join(root, 'input');
    output = join(root, 'output');
    await createFixture(input);
    approvalText = await readFile(join(input, 'approval.json'), 'utf8');
    manifest = await preparePublication(input, output, 'fixture');
  }, 30_000);

  afterAll(async () => {
    if (root) await rm(root, { recursive: true, force: true });
  });

  it('prepares and independently verifies 148 labeled fixture objects deterministically', async () => {
    expect(manifest.entries).toHaveLength(148);
    expect(
      manifest.entries.every(
        ({
          objectKey,
          contentType,
        }: {
          objectKey: string;
          contentType: string;
        }) =>
          objectKey.startsWith('fixtures/our-story/v1/') &&
          contentType === 'image/webp',
      ),
    ).toBe(true);
    const repeated = await preparePublication(
      input,
      join(root, 'repeat'),
      'fixture',
    );
    expect(repeated).toEqual(manifest);
    expect(await verifyPublication(output, 'fixture')).toEqual(manifest);
    await expect(verifyPublication(output, 'approved')).rejects.toThrow('mode');
    await expect(
      preparePublication(input, join(root, 'approved'), 'approved'),
    ).rejects.toThrow('mode');
  }, 30_000);

  it('grants read access to precisely the fixture manifest keys through production OIDC', () => {
    const template = storageTemplate(manifest);
    const resources = template.Resources;
    const bucket = resources.MediaBucket.Properties;
    expect(Object.values(bucket.PublicAccessBlockConfiguration)).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(bucket.OwnershipControls.Rules).toEqual([
      { ObjectOwnership: 'BucketOwnerEnforced' },
    ]);
    expect(bucket.BucketEncryption.ServerSideEncryptionConfiguration).toEqual([
      { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } },
    ]);
    const trust = JSON.parse(
      resources.MediaReadRole.Properties.AssumeRolePolicyDocument['Fn::Sub'],
    );
    expect(trust.Statement).toEqual([
      {
        Effect: 'Allow',
        Principal: {
          Federated:
            'arn:aws:iam::${AWS::AccountId}:oidc-provider/oidc.vercel.com/${VercelTeamSlug}',
        },
        Action: 'sts:AssumeRoleWithWebIdentity',
        Condition: {
          StringEquals: {
            'oidc.vercel.com/${VercelTeamSlug}:aud':
              'https://vercel.com/${VercelTeamSlug}',
            'oidc.vercel.com/${VercelTeamSlug}:sub':
              'owner:${VercelTeamSlug}:project:${VercelProjectName}:environment:production',
          },
        },
      },
    ]);
    const policies = Object.values(resources).filter(
      (resource) => resource.Type === 'AWS::IAM::ManagedPolicy',
    ) as unknown as {
      Properties: {
        Roles: { Ref: string }[];
        PolicyDocument: {
          Statement: {
            Action: string;
            Effect: string;
            Resource: { 'Fn::Sub': string }[];
          }[];
        };
      };
    }[];
    expect(policies).toHaveLength(6);
    const keys = policies.flatMap((policy) => {
      const document = policy.Properties.PolicyDocument;
      expect(policy.Properties.Roles).toEqual([{ Ref: 'MediaReadRole' }]);
      expect(document.Statement).toHaveLength(1);
      const statement = document.Statement[0];
      expect(statement.Action).toBe('s3:GetObject');
      expect(statement.Effect).toBe('Allow');
      const arns = statement.Resource.map((resource) =>
        resource['Fn::Sub'].replace(
          '${MediaBucket.Arn}',
          `arn:aws:s3:::${'x'.repeat(63)}`,
        ),
      );
      expect(
        JSON.stringify({
          ...document,
          Statement: [{ ...statement, Resource: arns }],
        }).length,
      ).toBeLessThan(6144);
      return statement.Resource.map((resource) => resource['Fn::Sub']);
    });
    expect(keys).toEqual(
      manifest.entries.map(
        ({ objectKey }: { objectKey: string }) =>
          '${MediaBucket.Arn}/' + objectKey,
      ),
    );
    expect(JSON.stringify(template).length).toBeLessThan(51200);
  });

  it('reports all missing, duplicate and unapproved input records before writing output', async () => {
    const approval = JSON.parse(approvalText);
    const missing = approval.assets.shift();
    approval.assets.push(approval.assets[0]);
    approval.assets.push({ ...missing, assetId: 'unapproved' });
    await writeFile(join(input, 'approval.json'), JSON.stringify(approval));
    try {
      await expect(
        preparePublication(input, join(root, 'invalid'), 'fixture'),
      ).rejects.toThrow(/Unapproved asset ID|Duplicate approval/);
      await expect(
        preparePublication(input, join(root, 'invalid'), 'fixture'),
      ).rejects.toThrow(`Missing approval: ${missing.assetId}`);
      await expect(lstat(join(root, 'invalid'))).rejects.toMatchObject({
        code: 'ENOENT',
      });
    } finally {
      await writeFile(join(input, 'approval.json'), approvalText);
    }
  });

  it('rejects missing input files and additional unapproved source files', async () => {
    const { file } = JSON.parse(approvalText).assets[0];
    const moved = join(root, file);
    await rename(join(input, file), moved);
    await writeFile(join(input, 'unapproved.jpg'), 'fixture');
    try {
      await expect(
        preparePublication(input, join(root, 'missing-input'), 'fixture'),
      ).rejects.toThrow(`Missing input: ${file}`);
      await expect(
        preparePublication(input, join(root, 'missing-input'), 'fixture'),
      ).rejects.toThrow('Unapproved input: unapproved.jpg');
    } finally {
      await rename(moved, join(input, file));
      await rm(join(input, 'unapproved.jpg'));
    }
  });

  it('rejects source changes after approval and output into the repository', async () => {
    const approval = JSON.parse(approvalText);
    approval.assets[0].sha256 = 'a'.repeat(64);
    await writeFile(join(input, 'approval.json'), JSON.stringify(approval));
    try {
      await expect(
        preparePublication(input, join(root, 'changed'), 'fixture'),
      ).rejects.toThrow('differs from approved bytes');
    } finally {
      await writeFile(join(input, 'approval.json'), approvalText);
    }
    await expect(
      preparePublication(
        input,
        join(process.cwd(), 'public', 'private-output'),
        'fixture',
      ),
    ).rejects.toThrow('outside the repository');
  });

  it('rejects a manifest validator that no longer matches an image', async () => {
    const path = join(output, 'manifest.json');
    const original = await readFile(path);
    const tampered = JSON.parse(original.toString());
    tampered.entries[0].etag = '"untrusted"';
    await writeFile(path, JSON.stringify(tampered));
    try {
      await expect(verifyPublication(output, 'fixture')).rejects.toThrow(
        'Manifest entry mismatch',
      );
    } finally {
      await writeFile(path, original);
    }
  });
});

it('applies EXIF orientation, strips metadata, preserves clean WebPs and rejects an unreviewed crop', async () => {
  const pixels = {
    create: { width: 80, height: 40, channels: 3 as const, background: '#cba' },
  };
  const jpeg = await sharp(pixels)
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
  const display = await prepareDisplay(jpeg, { width: 40, height: 80 });
  expect(await inspectWebp(display)).toEqual({ width: 40, height: 80 });
  expect(await prepareDisplay(display, { width: 40, height: 80 })).toEqual(
    display,
  );
  await expect(prepareDisplay(jpeg, { width: 40, height: 40 })).rejects.toThrow(
    'Reviewed crop',
  );
  const tainted = await sharp(pixels).webp().withMetadata().toBuffer();
  await expect(inspectWebp(tainted)).rejects.toThrow('metadata');
});
