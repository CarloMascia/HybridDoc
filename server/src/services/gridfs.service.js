import mongoose from "mongoose";
import { Readable } from "node:stream";

function getBucket() {
  if (!mongoose.connection.db) {
    throw new Error("MongoDB connection is not ready");
  }

  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "documents"
  });
}

export function uploadBufferToGridFS({
  buffer,
  filename,
  contentType,
  metadata = {}
}) {
  const bucket = getBucket();

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata
    });

    uploadStream.on("error", reject);
    uploadStream.on("finish", () => resolve(uploadStream.id));

    Readable.from(buffer).pipe(uploadStream);
  });
}

export async function deleteGridFSFile(fileId) {
  const bucket = getBucket();
  await bucket.delete(fileId);
}
