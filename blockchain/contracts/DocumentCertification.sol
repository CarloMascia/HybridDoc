// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DocumentCertification {

    struct Certification {
        address owner;
        uint256 timestamp;
        bool exists;
    }

    mapping(bytes32 => Certification) private certifications;

    event DocumentCertified(
        bytes32 indexed documentHash,
        address indexed owner,
        uint256 timestamp
    );

    function certifyDocument(bytes32 documentHash) external {
        require(
            documentHash != bytes32(0),
            "Invalid document hash"
        );

        require(
            !certifications[documentHash].exists,
            "Document already certified"
        );

        certifications[documentHash] = Certification({
            owner: msg.sender,
            timestamp: block.timestamp,
            exists: true
        });

        emit DocumentCertified(
            documentHash,
            msg.sender,
            block.timestamp
        );
    }

    function getCertification(
        bytes32 documentHash
    )
        external
        view
        returns (
            address owner,
            uint256 timestamp,
            bool exists
        )
    {
        Certification memory certification =
            certifications[documentHash];

        return (
            certification.owner,
            certification.timestamp,
            certification.exists
        );
    }
}