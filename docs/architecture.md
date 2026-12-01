# HybridDoc — Architecture Notes

## Obiettivo architetturale

HybridDoc separa la persistenza applicativa dalla prova immutabile di certificazione.

### MongoDB / GridFS

Gestisce:

- file originali;
- metadati;
- utenti applicativi;
- hash SHA-256 usato dal backend;
- stato `PENDING`, `CERTIFIED` o `FAILED`;
- riferimenti alla transazione blockchain.

### Blockchain

Registra esclusivamente:

- hash SHA-256 del documento;
- indirizzo del wallet certificatore (`msg.sender`);
- timestamp della certificazione.

Il documento completo non viene memorizzato on-chain.

## Componenti e connettori

```text
Utente
  |
  v
React + Vite
  |  REST/HTTP + JWT
  v
Node.js + Express
  |--------------------------|
  |                          |
  v                          v
MongoDB / GridFS          ethers.js
Mongoose / GridFS API        |
                             | JSON-RPC
                             v
                         Hardhat / EVM
                             |
                             v
                    DocumentCertification.sol
```

## Workflow di certificazione

```text
Upload
  |
  v
Calcolo SHA-256
  |
  v
GridFS + MongoDB: PENDING
  |
  v
certifyDocument(hash)
  |
  +--> transazione confermata --> CERTIFIED
  |
  +--> errore/chain offline ----> FAILED
```

MongoDB e blockchain non condividono una singola transazione atomica. Il backend funge quindi da orchestratore e gestisce la consistenza applicativa.

## Retry

Prima di inviare una nuova transazione per un documento `FAILED`, il backend interroga lo smart contract:

- se l'hash è già presente on-chain, riallinea MongoDB a `CERTIFIED` senza una nuova transazione;
- se l'hash è assente, prova nuovamente `certifyDocument(hash)`.

## Verifica

La verifica pubblica ricalcola SHA-256 sui byte del file e interroga direttamente lo smart contract. Il nome del file non influenza il risultato: stesso contenuto significa stesso hash; contenuto modificato significa hash differente.
