import 'server-only';

import { isDeepStrictEqual } from 'node:util';
import {
  ConditionalCheckFailedException,
  DynamoDBClient,
} from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  type QueryCommandInput,
} from '@aws-sdk/lib-dynamodb';
import { awsCredentialsProvider } from '@vercel/oidc-aws-credentials-provider';
import { isSubmissionId } from './parseRsvpSubmission';
import type { RsvpSubmission } from '@/components/rsvp/rsvpSubmission';

const EVENT_KEY = 'WEDDING';
const INDEX_NAME = 'bySubmittedAt';
const PAGE_SIZE = 25;
const AWS_REGION = 'eu-central-1';

export type StoredRsvpSubmission = RsvpSubmission & {
  eventKey: typeof EVENT_KEY;
  submittedOrder: string;
  createdAt: string;
  expiresAt: number;
};

export class InvalidRsvpCursorError extends Error {}

function decodeCursor(
  cursor: string,
): NonNullable<QueryCommandInput['ExclusiveStartKey']> {
  // The other key values are fixed or derivable from the sort key.
  if (cursor.length !== 82 || !/^[A-Za-z0-9_-]+$/.test(cursor))
    throw new InvalidRsvpCursorError();
  const decoded = Buffer.from(cursor, 'base64url');
  const submittedOrder = decoded.toString('utf8');
  const [createdAt, submissionId] = submittedOrder.split('#');
  if (
    decoded.toString('base64url') !== cursor ||
    submittedOrder.length !== 61 ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(createdAt) ||
    !Number.isFinite(Date.parse(createdAt)) ||
    new Date(createdAt).toISOString() !== createdAt ||
    !isSubmissionId(submissionId) ||
    submissionId !== submissionId.toLowerCase()
  )
    throw new InvalidRsvpCursorError();

  return { eventKey: EVENT_KEY, submittedOrder, submissionId };
}

export function createRsvpStorage(
  client: DynamoDBDocumentClient,
  table: string,
) {
  return {
    async save(submission: RsvpSubmission, expiresAt: number) {
      const createdAt = new Date().toISOString();
      const item: StoredRsvpSubmission = {
        ...submission,
        eventKey: EVENT_KEY,
        submittedOrder: `${createdAt}#${submission.submissionId}`,
        createdAt,
        expiresAt,
      };

      try {
        await client.send(
          new PutCommand({
            TableName: table,
            Item: item,
            ConditionExpression: 'attribute_not_exists(submissionId)',
          }),
        );
        return 'created' as const;
      } catch (error) {
        if (!(error instanceof ConditionalCheckFailedException)) throw error;
      }

      const { Item: existing } = await client.send(
        new GetCommand({
          TableName: table,
          Key: { submissionId: submission.submissionId },
          ConsistentRead: true,
        }),
      );
      if (
        existing?.submitterName === submission.submitterName &&
        isDeepStrictEqual(existing.guests, submission.guests)
      )
        return 'replayed' as const;
      return 'conflict' as const;
    },

    async list(cursor?: string) {
      const { Items = [], LastEvaluatedKey } = await client.send(
        new QueryCommand({
          TableName: table,
          IndexName: INDEX_NAME,
          KeyConditionExpression: 'eventKey = :event',
          FilterExpression: 'expiresAt > :now',
          ExpressionAttributeValues: {
            ':event': EVENT_KEY,
            ':now': Math.floor(Date.now() / 1000),
          },
          ScanIndexForward: false,
          Limit: PAGE_SIZE,
          ExclusiveStartKey:
            cursor === undefined ? undefined : decodeCursor(cursor),
        }),
      );
      return {
        submissions: Items as StoredRsvpSubmission[],
        nextCursor: LastEvaluatedKey
          ? Buffer.from(LastEvaluatedKey.submittedOrder).toString('base64url')
          : undefined,
      };
    },
  };
}

let storage: ReturnType<typeof createRsvpStorage> | undefined;

function productionStorage() {
  const {
    VERCEL,
    VERCEL_ENV,
    RSVP_DYNAMODB_TABLE: table,
    RSVP_AWS_ROLE_ARN: roleArn,
  } = process.env;
  if (
    VERCEL !== '1' ||
    VERCEL_ENV !== 'production' ||
    !table ||
    !/^[a-zA-Z0-9_.-]{3,255}$/.test(table) ||
    !roleArn ||
    !/^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/.test(roleArn)
  )
    throw new Error('RSVP storage is not configured');

  return (storage ??= createRsvpStorage(
    DynamoDBDocumentClient.from(
      new DynamoDBClient({
        region: AWS_REGION,
        ignoreConfiguredEndpointUrls: true,
        credentials: awsCredentialsProvider({
          roleArn,
          clientConfig: {
            region: AWS_REGION,
            ignoreConfiguredEndpointUrls: true,
          },
        }),
      }),
    ),
    table,
  ));
}

export async function saveRsvpSubmission(
  submission: RsvpSubmission,
  expiresAt: number,
) {
  return productionStorage().save(submission, expiresAt);
}

export async function listRsvpSubmissions(cursor?: string) {
  return productionStorage().list(cursor);
}
