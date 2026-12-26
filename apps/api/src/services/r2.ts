import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

function r2Config() {
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET ?? "texfood";
  const publicBase = process.env.R2_PUBLIC_BASE_URL?.replace(/\/$/, "");

  if (!endpoint || !accessKeyId || !secretAccessKey) return null;
  return { endpoint, accessKeyId, secretAccessKey, bucket, publicBase };
}

export function r2Enabled() {
  return r2Config() != null;
}

let client: S3Client | null = null;

function getClient() {
  const cfg = r2Config();
  if (!cfg) throw new Error("R2 konfiqurasiya olunmayıb");
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: cfg.endpoint,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
  }
  return { client, ...cfg };
}

/** Faylı R2-yə yükləyir; public URL qaytarır (R2_PUBLIC_BASE_URL lazımdır). */
export async function uploadPublicObject(key: string, body: Buffer, contentType: string) {
  const { client: s3, bucket, publicBase } = getClient();
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
  if (!publicBase) {
    throw new Error("R2_PUBLIC_BASE_URL təyin edin (R2 public domain və ya custom domain)");
  }
  return `${publicBase}/${key}`;
}