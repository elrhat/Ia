/**
 * Service for generating presigned URLs for S3 downloads
 * Optional - only used if AWS credentials are configured
 */

let S3Client, GetObjectCommand, getSignedUrl;

try {
  const s3Module = require('@aws-sdk/client-s3');
  const s3PresignerModule = require('@aws-sdk/s3-request-presigner');
  S3Client = s3Module.S3Client;
  GetObjectCommand = s3Module.GetObjectCommand;
  getSignedUrl = s3PresignerModule.getSignedUrl;
} catch (err) {
  console.warn('AWS SDK not installed. S3 presigned URLs will not be available.');
  console.warn('To enable S3 support, install: npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner');
}

/**
 * Generate a presigned URL for an S3 object
 * @param {string} s3Url - S3 URL in format s3://bucket/key
 * @param {number} expiresIn - URL expiration time in seconds (default 3600)
 */
async function generatePresignedUrl(s3Url, expiresIn = 3600) {
  if (!S3Client || !GetObjectCommand || !getSignedUrl) {
    throw new Error('AWS SDK not available. Install @aws-sdk/client-s3 and @aws-sdk/s3-request-presigner');
  }

  const region = process.env.AWS_REGION;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  
  if (!region || !accessKeyId || !secretAccessKey) {
    throw new Error('AWS credentials not configured');
  }

  // Parse S3 URL
  const s3Match = s3Url.match(/^s3:\/\/([^\/]+)\/(.+)$/);
  if (!s3Match) {
    throw new Error('Invalid S3 URL format. Expected s3://bucket/key');
  }

  const bucket = s3Match[1];
  const key = s3Match[2];

  // Use bucket from URL or fallback to env var
  const finalBucket = bucket || process.env.AWS_S3_BUCKET;
  if (!finalBucket) {
    throw new Error('S3 bucket not specified');
  }

  try {
    const client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey
      }
    });

    const command = new GetObjectCommand({
      Bucket: finalBucket,
      Key: key
    });

    const presignedUrl = await getSignedUrl(client, command, { expiresIn });
    return presignedUrl;
  } catch (err) {
    console.error('Failed to generate presigned URL:', err);
    throw new Error('Failed to generate presigned URL');
  }
}

module.exports = {
  generatePresignedUrl
};
