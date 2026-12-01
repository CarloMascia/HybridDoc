import { Router } from "express";
import {
  createDocument,
  getDocumentById,
  listDocuments,
  retryDocumentCertification,
  verifyDocumentOnBlockchain
} from "../controllers/document.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = Router();

router.post(
  "/verify/blockchain",
  upload.single("file"),
  verifyDocumentOnBlockchain
);

router.use(requireAuth);

router.post("/", upload.single("file"), createDocument);
router.get("/", listDocuments);
router.get("/:id", getDocumentById);
router.post("/:id/retry-certification", retryDocumentCertification);

export default router;
