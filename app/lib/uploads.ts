import AWS from 'aws-sdk';
import { shortId } from './short-id';

const BUCKET = 'personal-portfolio-1904';
const CDN = 'https://d1xyk52624qxh5.cloudfront.net';
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const s3 = new AWS.S3({
  region: process.env.AWS_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  signatureVersion: 'v4',
});

// Presigned PUT so the image bytes go straight from the phone to S3 and never
// through a Vercel function.
export function presignNoteImage(contentType: string) {
  let ext = ALLOWED[contentType];
  if (!ext) {
    throw new Error(`Unsupported image type: ${contentType}`);
  }

  let key = `notes/${shortId()}.${ext}`;

  return {
    uploadUrl: s3.getSignedUrl('putObject', {
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType,
      Expires: 120,
    }),
    url: `${CDN}/${key}`,
  };
}
