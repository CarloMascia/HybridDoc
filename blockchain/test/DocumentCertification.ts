import { expect } from "chai";
import { network } from "hardhat";

describe("DocumentCertification", function () {

  async function deployContract() {
    const { ethers } = await network.connect();

    const [owner, otherUser] = await ethers.getSigners();

    const DocumentCertification =
      await ethers.getContractFactory("DocumentCertification");

    const contract : any =
      await DocumentCertification.deploy();

    await contract.waitForDeployment();

    return {
      ethers,
      contract,
      owner,
      otherUser
    };
  }

  it("should certify a document", async function () {
    const {
      ethers,
      contract,
      owner
    } = await deployContract();

    const hash = ethers.sha256(
      ethers.toUtf8Bytes("test-document")
    );

    await contract.certifyDocument(hash);

    const certification =
      await contract.getCertification(hash);

    expect(certification.owner)
      .to.equal(owner.address);

    expect(certification.timestamp)
      .to.be.greaterThan(0n);

    expect(certification.exists)
      .to.equal(true);
  });

  it("should reject duplicate certification", async function () {
    const {
      ethers,
      contract
    } = await deployContract();

    const hash = ethers.sha256(
      ethers.toUtf8Bytes("duplicate-document")
    );

    await contract.certifyDocument(hash);

    await expect(
      contract.certifyDocument(hash)
    ).to.be.revertedWith(
      "Document already certified"
    );
  });

  it("should associate certification with the sender", async function () {
    const {
      ethers,
      contract,
      otherUser
    } = await deployContract();

    const hash = ethers.sha256(
      ethers.toUtf8Bytes("user-document")
    );

    await contract
      .connect(otherUser)
      .certifyDocument(hash);

    const certification =
      await contract.getCertification(hash);

    expect(certification.owner)
      .to.equal(otherUser.address);
  });

});