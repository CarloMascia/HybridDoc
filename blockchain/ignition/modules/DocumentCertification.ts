import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("DocumentCertificationModule", (m) => {

  const documentCertification =
    m.contract("DocumentCertification");

  return {
    documentCertification
  };

});