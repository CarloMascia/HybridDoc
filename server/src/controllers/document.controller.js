import mongoose from "mongoose";
import { Document } from "../models/Document.js";
import {
  certifyDocumentOnBlockchain,
  getCertificationFromBlockchain
} from "../services/blockchain.service.js";
import {
  deleteGridFSFile,
  uploadBufferToGridFS
} from "../services/gridfs.service.js";
import { sha256 } from "../services/hash.service.js";

function serializeDocument(document) {
  return {
    id: document._id,
    ownerId: document.ownerId,
    filename: document.filename,
    description: document.description,
    mimeType: document.mimeType,
    size: document.size,
    sha256: document.sha256,
    status: document.status,
    blockchain: document.blockchain,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    certifiedAt: document.certifiedAt
  };
}

export async function createDocument(req, res, next) {
  let gridFsId = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        error: "A file is required in the 'file' field"
      });
    }

    const hash = sha256(req.file.buffer);

    gridFsId = await uploadBufferToGridFS({
      buffer: req.file.buffer,
      filename: req.file.originalname,
      contentType: req.file.mimetype,
      metadata: {
        ownerId: req.auth.userId,
        sha256: hash
      }
    });

    const document = await Document.create({
      ownerId: req.auth.userId,
      filename: req.file.originalname,
      description: req.body.description || "",
      mimeType: req.file.mimetype || "application/octet-stream",
      size: req.file.size,
      gridFsId,
      sha256: hash,
      status: "PENDING"
    });

    try {
      const blockchainResult = await certifyDocumentOnBlockchain(hash);

      document.status = "CERTIFIED";
      document.blockchain = {
        transactionHash: blockchainResult.transactionHash,
        blockNumber: blockchainResult.blockNumber,
        contractAddress: blockchainResult.contractAddress
      };
      document.certifiedAt = new Date();

      await document.save();
    } catch (blockchainError) {
      console.error("Blockchain certification failed:", blockchainError);

      document.status = "FAILED";
      await document.save();
    }

    return res.status(201).json({
      document: serializeDocument(document),
      message:
        document.status === "CERTIFIED"
          ? "Documento salvato e certificato sulla blockchain."
          : "Documento salvato, ma la blockchain non è disponibile. Potrai riprovare la certificazione."
    });
  } catch (error) {
    // Se MongoDB fallisce dopo l'upload, elimina il file rimasto senza record associato.
    if (gridFsId) {
      try {
        await deleteGridFSFile(gridFsId);
      } catch (cleanupError) {
        console.error("Failed to clean up orphan GridFS file:", cleanupError);
      }
    }

    next(error);
  }
}

export async function listDocuments(req, res, next) {
  try {
    const documents = await Document.find({
      ownerId: req.auth.userId
    }).sort({ createdAt: -1 });

    return res.json({
      documents: documents.map(serializeDocument)
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocumentById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid document id"
      });
    }

    const document = await Document.findOne({
      _id: req.params.id,
      ownerId: req.auth.userId
    });

    if (!document) {
      return res.status(404).json({
        error: "Document not found"
      });
    }

    return res.json({
      document: serializeDocument(document)
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyDocumentOnBlockchain(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "A file is required in the 'file' field"
      });
    }

    const hash = sha256(req.file.buffer);
    const certification = await getCertificationFromBlockchain(hash);

    if (!certification.exists) {
      return res.status(200).json({
        certified: false,
        sha256: hash,
        message: "Document is not certified on blockchain."
      });
    }

    return res.status(200).json({
      certified: true,
      sha256: hash,
      blockchain: {
        certifier: certification.owner,
        timestamp: certification.timestamp,
        certifiedAt: new Date(
          certification.timestamp * 1000
        ).toISOString(),
        contractAddress: process.env.CONTRACT_ADDRESS
      },
      message: "Document certification verified on blockchain."
    });
  } catch (error) {
    next(error);
  }
}

export async function retryDocumentCertification(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        error: "Invalid document id"
      });
    }

    const document = await Document.findOne({
      _id: req.params.id,
      ownerId: req.auth.userId
    });

    if (!document) {
      return res.status(404).json({
        error: "Document not found"
      });
    }

    if (document.status === "CERTIFIED") {
      return res.status(400).json({
        error: "Document is already certified"
      });
    }

    // Controlla prima la chain: una transazione precedente potrebbe essere riuscita
    // anche se MongoDB non è stato aggiornato.
    const existingCertification =
      await getCertificationFromBlockchain(document.sha256);

    if (existingCertification.exists) {
      document.status = "CERTIFIED";
      document.blockchain = {
        ...document.blockchain,
        contractAddress: process.env.CONTRACT_ADDRESS
      };
      document.certifiedAt = new Date(
        existingCertification.timestamp * 1000
      );

      await document.save();

      return res.status(200).json({
        document: serializeDocument(document),
        message:
          "La certificazione era già presente sulla blockchain. Lo stato locale è stato riallineato."
      });
    }

    const blockchainResult =
      await certifyDocumentOnBlockchain(document.sha256);

    document.status = "CERTIFIED";
    document.blockchain = {
      transactionHash: blockchainResult.transactionHash,
      blockNumber: blockchainResult.blockNumber,
      contractAddress: blockchainResult.contractAddress
    };
    document.certifiedAt = new Date();

    await document.save();

    return res.status(200).json({
      document: serializeDocument(document),
      message: "Certificazione completata con successo."
    });
  } catch (error) {
    console.error("Blockchain certification retry failed:", error);
    next(error);
  }
}
