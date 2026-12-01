import multer from "multer";

const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 10;
const maxFileSizeBytes = maxFileSizeMb * 1024 * 1024;

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSizeBytes
  }
});
