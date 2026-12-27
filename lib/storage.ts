import { mkdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import { createReadStream, type ReadStream } from "node:fs";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const ROOT = path.resolve(process.env.UPLOAD_DIR || ".storage");
const driver = process.env.STORAGE_DRIVER === "s3" ? "s3" : "local";

function s3() {
  return new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
}

export function safeKey(key: string) {
  return key.replace(/\\/g, "/").replace(/\.\./g, "").replace(/^\/+/, "");
}

function localPath(key: string) {
  const p = path.resolve(ROOT, safeKey(key));
  if (!p.startsWith(ROOT)) throw new Error("Invalid storage key");
  return p;
}

export async function putObject(
  key: string,
  body: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
) {
  key = safeKey(key);
  if (driver === "s3") {
    await s3().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return key;
  }
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  return key;
}

export async function getObjectBuffer(key: string) {
  key = safeKey(key);
  if (driver === "s3") {
    const res = await s3().send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
    );
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) throw new Error("Object is empty");
    return Buffer.from(bytes);
  }
  return readFile(localPath(key));
}

export async function getObjectStream(key: string): Promise<{
  stream: ReadableStream | ReadStream;
  size: number;
  contentType?: string;
}> {
  key = safeKey(key);
  if (driver === "s3") {
    const res = await s3().send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
    );
    if (!res.Body) throw new Error("Object not found");
    return {
      stream: res.Body.transformToWebStream(),
      size: res.ContentLength ?? 0,
      contentType: res.ContentType,
    };
  }
  const file = localPath(key);
  const info = await stat(file);
  return { stream: createReadStream(file), size: info.size };
}

export async function objectExists(key: string) {
  key = safeKey(key);
  try {
    if (driver === "s3") {
      await s3().send(new HeadObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
    } else {
      await stat(localPath(key));
    }
    return true;
  } catch {
    return false;
  }
}

export async function deleteObject(key: string) {
  key = safeKey(key);
  if (driver === "s3") {
    await s3().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
    return;
  }
  try {
    await unlink(localPath(key));
  } catch {
    // already gone
  }
}

export async function localFilePath(key: string) {
  if (driver === "s3") {
    const buffer = await getObjectBuffer(key);
    const tmp = path.join(ROOT, "tmp", `${Date.now()}-${path.basename(key)}`);
    await mkdir(path.dirname(tmp), { recursive: true });
    await writeFile(tmp, buffer);
    return tmp;
  }
  return localPath(key);
}

export function storageDriver() {
  return driver;
}
