import mongoose from "mongoose";

const blockchainSchema = new mongoose.Schema(
  {
    transactionHash: {
      type: String,
      default: null
    },
    blockNumber: {
      type: Number,
      default: null
    },
    contractAddress: {
      type: String,
      default: null
    }
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    filename: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500
    },
    mimeType: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    },
    gridFsId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    sha256: {
      type: String,
      required: true,
      index: true,
      minlength: 64,
      maxlength: 64,
      lowercase: true
    },
    status: {
      type: String,
      enum: ["PENDING", "CERTIFIED", "FAILED"],
      default: "PENDING",
      required: true,
      index: true
    },
    blockchain: {
      type: blockchainSchema,
      default: () => ({})
    },
    certifiedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

documentSchema.index({ ownerId: 1, createdAt: -1 });

export const Document =
  mongoose.models.Document || mongoose.model("Document", documentSchema);
