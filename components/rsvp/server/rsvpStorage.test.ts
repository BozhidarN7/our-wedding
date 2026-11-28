// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider';
import { listRsvpSubmissions, saveRsvpSubmission } from './rsvpStorage';

vi.mock('server-only', () => ({}));
vi.mock('@vercel/oidc-aws-credentials-provider', () => ({
  awsCredentialsProvider: vi.fn(() => {
    throw new Error('Unexpected credential provider call');
  }),
}));

describe('production RSVP storage configuration', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['VERCEL', undefined],
    ['VERCEL_ENV', 'preview'],
    ['RSVP_DYNAMODB_TABLE', 'invalid/table'],
    ['RSVP_AWS_ROLE_ARN', 'invalid-arn'],
  ])(
    'does not access AWS when %s is missing or invalid (%s)',
    async (name, value) => {
      vi.stubEnv('VERCEL', '1');
      vi.stubEnv('VERCEL_ENV', 'production');
      vi.stubEnv('RSVP_DYNAMODB_TABLE', 'wedding-test');
      vi.stubEnv('RSVP_AWS_ROLE_ARN', 'arn:aws:iam::000000000000:role/test');
      vi.stubEnv(name, value);

      await expect(listRsvpSubmissions()).rejects.toThrow(
        'RSVP storage is not configured',
      );
      await expect(
        saveRsvpSubmission(
          {
            submissionId: '67ce267f-6a21-4545-b7c4-2b8caa6001ca',
            submitterName: 'Synthetic',
            guests: [{ name: 'Synthetic', attendance: 'no' }],
          },
          2051222400,
        ),
      ).rejects.toThrow('RSVP storage is not configured');
      expect(awsCredentialsProvider).not.toHaveBeenCalled();
    },
  );
});
