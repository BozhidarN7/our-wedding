// The caller must supply a manifest returned by verifyPublication.
export function storageTemplate(manifest) {
  const bucket = { Ref: 'MediaBucket' };
  const bucketArn = { 'Fn::GetAtt': ['MediaBucket', 'Arn'] };
  const objectArn = (key) => ({ 'Fn::Sub': '${MediaBucket.Arn}/' + key });
  const tags = [
    { Key: 'OurStoryMode', Value: manifest.mode },
    { Key: 'OurStoryManifest', Value: manifest.version },
  ];
  const resources = {
    MediaBucket: {
      Type: 'AWS::S3::Bucket',
      DeletionPolicy: 'Retain',
      UpdateReplacePolicy: 'Retain',
      Properties: {
        PublicAccessBlockConfiguration: {
          BlockPublicAcls: true,
          IgnorePublicAcls: true,
          BlockPublicPolicy: true,
          RestrictPublicBuckets: true,
        },
        OwnershipControls: {
          Rules: [{ ObjectOwnership: 'BucketOwnerEnforced' }],
        },
        BucketEncryption: {
          ServerSideEncryptionConfiguration: [
            { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } },
          ],
        },
        Tags: tags,
      },
    },
    MediaBucketPolicy: {
      Type: 'AWS::S3::BucketPolicy',
      Properties: {
        Bucket: bucket,
        PolicyDocument: {
          Version: '2012-10-17',
          Statement: [
            {
              Sid: 'RequireTLS',
              Effect: 'Deny',
              Principal: '*',
              Action: 's3:*',
              Resource: [bucketArn, objectArn('*')],
              Condition: { Bool: { 'aws:SecureTransport': 'false' } },
            },
          ],
        },
      },
    },
    MediaReadRole: {
      Type: 'AWS::IAM::Role',
      Properties: {
        AssumeRolePolicyDocument: {
          'Fn::Sub': JSON.stringify({
            Version: '2012-10-17',
            Statement: [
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
            ],
          }),
        },
        Tags: tags,
      },
    },
  };
  // Keep each managed policy below the 6,144-character IAM limit even with
  // a maximum-length S3 bucket name. Exact keys need several policies.
  const keysPerPolicy = 25;
  for (
    let offset = 0;
    offset < manifest.entries.length;
    offset += keysPerPolicy
  ) {
    const keys = manifest.entries
      .slice(offset, offset + keysPerPolicy)
      .map(({ objectKey }) => objectKey);
    resources[`ReadObjects${offset / keysPerPolicy + 1}`] = {
      Type: 'AWS::IAM::ManagedPolicy',
      Properties: {
        Roles: [{ Ref: 'MediaReadRole' }],
        PolicyDocument: {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Action: 's3:GetObject',
              Resource: keys.map(objectArn),
            },
          ],
        },
      },
    };
  }
  return {
    AWSTemplateFormatVersion: '2010-09-09',
    Description: `Private Our Story ${manifest.mode} media in Frankfurt`,
    Parameters: {
      VercelTeamSlug: { Type: 'String', AllowedPattern: '[a-z0-9][a-z0-9-]*' },
      VercelProjectName: {
        Type: 'String',
        AllowedPattern: '(?!.*---)[a-z0-9._-]+',
        MaxLength: 100,
      },
    },
    Rules: {
      FrankfurtOnly: {
        Assertions: [
          {
            Assert: { 'Fn::Equals': [{ Ref: 'AWS::Region' }, 'eu-central-1'] },
            AssertDescription: 'Deploy in eu-central-1.',
          },
        ],
      },
    },
    Resources: resources,
    Outputs: {
      MediaBucketName: { Value: bucket },
      MediaReadRoleArn: { Value: { 'Fn::GetAtt': ['MediaReadRole', 'Arn'] } },
      MediaRegion: { Value: { Ref: 'AWS::Region' } },
      PublicationMode: { Value: manifest.mode },
      ManifestVersion: { Value: manifest.version },
    },
  };
}
