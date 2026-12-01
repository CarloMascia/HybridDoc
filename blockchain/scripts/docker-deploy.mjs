import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { ContractFactory, JsonRpcProvider, Wallet } from "ethers";

const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || "http://blockchain:8545";
const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
const addressFile = process.env.CONTRACT_ADDRESS_FILE || "/deployment/contract-address";

if (!privateKey) {
  throw new Error("BLOCKCHAIN_PRIVATE_KEY is required");
}

const artifactPath = new URL(
  "../artifacts/contracts/DocumentCertification.sol/DocumentCertification.json",
  import.meta.url
);

async function waitForRpc(provider) {
  for (let attempt = 1; attempt <= 60; attempt += 1) {
    try {
      await provider.getBlockNumber();
      return;
    } catch {
      if (attempt === 60) {
        throw new Error(`Blockchain RPC not available at ${rpcUrl}`);
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}

async function readReusableAddress(provider) {
  try {
    const existingAddress = (await readFile(addressFile, "utf8")).trim();
    if (!existingAddress) {
      return null;
    }

    const code = await provider.getCode(existingAddress);
    return code && code !== "0x" ? existingAddress : null;
  } catch {
    return null;
  }
}

const provider = new JsonRpcProvider(rpcUrl);
await waitForRpc(provider);

const reusableAddress = await readReusableAddress(provider);
if (reusableAddress) {
  console.log(`Reusing DocumentCertification at ${reusableAddress}`);
  process.exit(0);
}

const artifact = JSON.parse(await readFile(artifactPath, "utf8"));
const wallet = new Wallet(privateKey, provider);
const factory = new ContractFactory(artifact.abi, artifact.bytecode, wallet);

console.log("Deploying DocumentCertification...");
const contract = await factory.deploy();
await contract.waitForDeployment();

const address = await contract.getAddress();
await mkdir(dirname(addressFile), { recursive: true });
await writeFile(addressFile, `${address}\n`, "utf8");

console.log(`DocumentCertification deployed at ${address}`);
console.log(`Contract address written to ${addressFile}`);
