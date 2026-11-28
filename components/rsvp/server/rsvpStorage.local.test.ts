// @vitest-environment node

import { randomUUID } from 'node:crypto';
import {
  CreateTableCommand,
  DeleteTableCommand,
  DescribeTimeToLiveCommand,
  DynamoDBClient,
  UpdateTimeToLiveCommand,
} from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from '@aws-sdk/lib-dynamodb';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { InvalidRsvpCursorError, createRsvpStorage } from './rsvpStorage';
import type { RsvpSubmission } from '@/components/rsvp/rsvpSubmission';

vi.mock('server-only', () => ({}));

describe.skipIf(process.env.RSVP_TEST_DYNAMODB_LOCAL !== '1')(
  'RSVP storage with DynamoDB Local',
  () => {
    const client = new DynamoDBClient({
      endpoint: 'http://127.0.0.1:38000',
      region: 'eu-central-1',
      credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
      maxAttempts: 1,
    });
    const document = DynamoDBDocumentClient.from(client);
    const table = `rsvp-test-${randomUUID()}`;
    const storage = createRsvpStorage(document, table);
    let createdTable = false;

    beforeAll(async () => {
      await client.send(
        new CreateTableCommand({
          TableName: table,
          BillingMode: 'PAY_PER_REQUEST',
          AttributeDefinitions: [
            { AttributeName: 'submissionId', AttributeType: 'S' },
            { AttributeName: 'eventKey', AttributeType: 'S' },
            { AttributeName: 'submittedOrder', AttributeType: 'S' },
          ],
          KeySchema: [{ AttributeName: 'submissionId', KeyType: 'HASH' }],
          GlobalSecondaryIndexes: [
            {
              IndexName: 'bySubmittedAt',
              KeySchema: [
                { AttributeName: 'eventKey', KeyType: 'HASH' },
                { AttributeName: 'submittedOrder', KeyType: 'RANGE' },
              ],
              Projection: {
                ProjectionType: 'INCLUDE',
                NonKeyAttributes: [
                  'createdAt',
                  'expiresAt',
                  'submitterName',
                  'guests',
                ],
              },
            },
          ],
        }),
      );
      createdTable = true;
      await client.send(
        new UpdateTimeToLiveCommand({
          TableName: table,
          TimeToLiveSpecification: {
            AttributeName: 'expiresAt',
            Enabled: true,
          },
        }),
      );
    });

    afterAll(async () => {
      try {
        if (createdTable)
          await client.send(new DeleteTableCommand({ TableName: table }));
      } finally {
        client.destroy();
      }
    });

    it('saves concurrent retries once, queries newest first, and pages past expired entries', async () => {
      const first: RsvpSubmission = {
        submissionId: randomUUID(),
        submitterName: 'Synthetic RSVP',
        guests: [{ name: 'Synthetic guest', attendance: 'no' }],
      };
      const ttl = await client.send(
        new DescribeTimeToLiveCommand({ TableName: table }),
      );
      expect(ttl.TimeToLiveDescription).toMatchObject({
        AttributeName: 'expiresAt',
        TimeToLiveStatus: expect.stringMatching(/^ENABL(?:ED|ING)$/),
      });

      const expiresAt = Math.floor(Date.now() / 1000) + 86400;
      const outcomes = await Promise.all(
        Array.from({ length: 8 }, () => storage.save(first, expiresAt)),
      );
      expect(outcomes.sort()).toEqual([
        'created',
        ...Array(7).fill('replayed'),
      ]);
      expect(
        await storage.save(
          { ...first, guests: [{ name: 'Different', attendance: 'no' }] },
          expiresAt,
        ),
      ).toBe('conflict');
      expect(await storage.save(first, expiresAt + 1)).toBe('replayed');

      const { Item: original } = await document.send(
        new GetCommand({
          TableName: table,
          Key: { submissionId: first.submissionId },
          ConsistentRead: true,
        }),
      );
      expect(original).toMatchObject({
        ...first,
        expiresAt,
        eventKey: 'WEDDING',
      });
      expect(original?.submittedOrder).toBe(
        `${original?.createdAt}#${first.submissionId}`,
      );

      const time = Date.now() + 1000;
      const second = { ...first, submissionId: randomUUID() };
      const put = async (
        submission: RsvpSubmission,
        time: number,
        expiresAt: number,
      ) => {
        const createdAt = new Date(time).toISOString();
        await document.send(
          new PutCommand({
            TableName: table,
            Item: {
              ...submission,
              eventKey: 'WEDDING',
              createdAt,
              expiresAt,
              submittedOrder: `${createdAt}#${submission.submissionId}`,
            },
          }),
        );
      };
      await put(second, time, expiresAt);
      await Promise.all(
        Array.from({ length: 25 }, (_, index) =>
          put(
            { ...first, submissionId: randomUUID() },
            time + index + 1,
            Math.floor(Date.now() / 1000) - 1,
          ),
        ),
      );

      const page = await storage.list();
      expect(page.submissions).toEqual([]);
      expect(page.nextCursor).toEqual(expect.any(String));
      const next = await storage.list(page.nextCursor);
      expect(next.submissions.map(({ submissionId }) => submissionId)).toEqual([
        second.submissionId,
        first.submissionId,
      ]);
      expect(next.nextCursor).toBeUndefined();
      await expect(storage.list('invalid')).rejects.toBeInstanceOf(
        InvalidRsvpCursorError,
      );
    });
  },
);
