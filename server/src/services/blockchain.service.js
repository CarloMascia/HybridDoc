import { Contract, JsonRpcProvider, Wallet } from "ethers";

const abi = [
  "function certifyDocument(bytes32 documentHash) external",
  "function getCertification(bytes32 documentHash) external view returns (address owner, uint256 timestamp, bool exists)"
];

function getBlockchainConfig() {
  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
  const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
  const contractAddress = process.env.CONTRACT_ADDRESS;

  if (!rpcUrl) {
    throw new Error("BLOCKCHAIN_RPC_URL is not configured");
  }

  if (!privateKey) {
    throw new Error("BLOCKCHAIN_PRIVATE_KEY is not configured");
  }

  if (!contractAddress) {
    throw new Error("CONTRACT_ADDRESS is not configured");
  }

  return { rpcUrl, privateKey, contractAddress };
}

function getContract() {
  const { rpcUrl, privateKey, contractAddress } = getBlockchainConfig();
  const provider = new JsonRpcProvider(rpcUrl);
  const wallet = new Wallet(privateKey, provider);

  return new Contract(contractAddress, abi, wallet);
}

export async function certifyDocumentOnBlockchain(sha256) {
  const contract = getContract();
  const documentHash = `0x${sha256}`;

  const transaction = await contract.certifyDocument(documentHash);
  const receipt = await transaction.wait();

  return {
    transactionHash: transaction.hash,
    blockNumber: receipt.blockNumber,
    contractAddress: await contract.getAddress()
  };
}

export async function getCertificationFromBlockchain(sha256) {
  const contract = getContract();
  const documentHash = `0x${sha256}`;

  const [owner, timestamp, exists] =
    await contract.getCertification(documentHash);

  return {
    owner,
    timestamp: Number(timestamp),
    exists
  };
}
