# HybridDoc

HybridDoc è un prototipo di architettura ibrida che integra un database NoSQL con una blockchain per la certificazione e la verifica dell'integrità dei documenti.

Il progetto è stato sviluppato nell'ambito di Advanced Software Engineering come implementazione del tema "Blockchain and NoSQL – Hybrid Architecture".

## Obiettivo

L'obiettivo è mostrare come MongoDB e blockchain possano essere utilizzati insieme nello stesso workflow, sfruttando i vantaggi di entrambe le tecnologie.

L'architettura evita di memorizzare l'intero documento sulla blockchain: i dati che richiedono storage efficiente rimangono nel database NoSQL, mentre la blockchain conserva esclusivamente le informazioni per cui è utile l'immutabilità.

MongoDB / GridFS viene utilizzato per:
- file originali;
- metadati;
- utenti;
- descrizioni;
- stato della certificazione;
- informazioni applicative.

La blockchain viene utilizzata per:
- hash SHA-256 del documento;
- indirizzo del certificatore;
- timestamp della certificazione;
- prova immutabile dell'esistenza del documento.

## Architettura

Il sistema è composto da:
- React + Vite per il frontend;
- Node.js + Express per il backend REST;
- MongoDB come database NoSQL;
- GridFS per la memorizzazione dei documenti;
- Solidity per lo smart contract;
- Hardhat come ambiente blockchain Ethereum-compatible locale;
- ethers.js per la comunicazione backend/blockchain;
- JWT per l'autenticazione;
- SHA-256 per l'identificazione dei documenti;
- Docker + Docker Compose per creare un ambiente di esecuzione riproducibile dei diversi componenti.

Il frontend comunica esclusivamente con il backend tramite API REST. Il backend svolge il ruolo di orchestratore tra MongoDB/GridFS e blockchain e mantiene private le credenziali utilizzate per firmare le transazioni.

## Stati della certificazione

Ogni documento può assumere uno dei seguenti stati:
- `PENDING`
- `CERTIFIED`
- `FAILED`

Il documento viene inizialmente registrato nel database con stato `PENDING`.

1. Se la transazione blockchain viene completata correttamente, lo stato diventa `CERTIFIED`.
2. Se la blockchain non è disponibile o la transazione fallisce, lo stato diventa `FAILED` e il sistema consente successivamente di effettuare un retry della certificazione.

Prima di generare una nuova transazione durante il retry, il backend verifica se l'hash è già presente on-chain. Se la certificazione esiste già, MongoDB viene riallineato a `CERTIFIED` senza creare una transazione duplicata.

### Gestione degli errori blockchain

Gli errori di rete della blockchain vengono registrati nei log del backend, ma non vengono esposti direttamente all'utente. Se il nodo non è disponibile, il client riceve un messaggio applicativo comprensibile e il documento rimane salvato con stato `FAILED`.

Dopo il ripristino del nodo, il retry può completare la certificazione oppure riallineare lo stato locale se l'hash risulta già presente on-chain.

## Verifica dei documenti

La verifica è basata sul contenuto del file e non sul suo nome. Il sistema:

1. riceve il documento;
2. calcola il relativo SHA-256;
3. interroga lo smart contract;
4. verifica se l'hash è presente sulla blockchain.

Una copia identica di un documento certificato produce lo stesso SHA-256 e viene quindi riconosciuta come certificata. Un documento modificato produce invece un hash differente.

## Struttura del progetto

hybrid-doc/
├── client/                 frontend React + Vite
├── server/                 backend Node.js + Express
├── blockchain/             Hardhat + Solidity
├── docs/                   documentazione architetturale
├── docker-compose.yml      orchestrazione dei container
└── .env.docker.example     variabili opzionali per Docker Compose

### client

Frontend React con funzionalità principali:
- login;
- registrazione;
- dashboard;
- upload documenti;
- visualizzazione dello stato della certificazione;
- retry di una certificazione fallita;
- verifica blockchain.


### server

Backend Node.js / Express che gestisce:
- autenticazione JWT;
- MongoDB;
- GridFS;
- SHA-256;
- API REST;
- comunicazione con lo smart contract;
- gestione degli errori e retry.

### blockchain

Contiene:
- smart contract Solidity;
- test;
- configurazione Hardhat;
- modulo di deployment Ignition;
- script di deployment automatico utilizzato dall'ambiente Docker.

Smart contract principale: `DocumentCertification.sol`.

## Avvio rapido con Docker Compose

### Requisiti

È necessario avere installati:
- Docker;
- Docker Compose v2.

Dalla cartella principale del progetto eseguire:
docker compose up --build


Docker Compose avvia automaticamente:

1. `mongodb` – database MongoDB;
2. `blockchain` – nodo Hardhat locale sulla porta `8545`;
3. `deploy-contract` – deployment automatico di `DocumentCertification.sol`;
4. `backend` – API Express sulla porta `3000`;
5. `frontend` – applicazione Vite sulla porta `5173`.

Al termine dell'avvio:

- Frontend: `http://localhost:5173`
- Health check backend: `http://localhost:3000/api/health`
- JSON-RPC Hardhat: `http://localhost:8545`

### Deployment automatico dello smart contract

Il servizio `deploy-contract`:

1. attende che il nodo Hardhat sia disponibile;
2. esegue il deployment di `DocumentCertification.sol`;
3. scrive l'indirizzo risultante nel volume Docker condiviso `deployment-data`;
4. termina con successo.

Il backend parte solo dopo il completamento del deployment. Il suo `docker-entrypoint.sh` legge l'indirizzo dal file condiviso e lo espone al processo Node.js come variabile `CONTRACT_ADDRESS`.

In questo modo l'indirizzo dello smart contract viene propagato automaticamente senza modifiche manuali alla configurazione.


### Arresto dei container

Per arrestare l'ambiente:
docker compose down

Per eliminare anche i volumi Docker e ripartire da un ambiente completamente pulito:
docker compose down -v

### Nota sulla persistenza della blockchain locale

MongoDB utilizza un volume Docker per mantenere i dati applicativi tra le diverse esecuzioni del progetto.
La componente blockchain utilizza invece Hardhat come rete Ethereum-compatible locale destinata allo sviluppo e ai test.
Per garantire un ambiente coerente e riproducibile durante le dimostrazioni, è possibile inizializzare nuovamente tutti i servizi con:
docker compose down -v
docker compose up --build


In un ambiente di produzione, Hardhat verrebbe sostituito da una rete blockchain persistente, mantenendo invariata la logica applicativa di HybridDoc.


## API principali

Il backend espone API REST per:
- registrazione e autenticazione degli utenti;
- caricamento e consultazione dei documenti;
- verifica pubblica della certificazione sulla blockchain;
- retry delle certificazioni fallite.
Gli endpoint principali sono:

POST /api/auth/register
POST /api/auth/login

POST /api/documents
GET  /api/documents
GET  /api/documents/:id

POST /api/documents/verify/blockchain

POST /api/documents/:id/retry-certification

La verifica blockchain è pubblica, mentre le operazioni sui documenti personali richiedono autenticazione.


## Gestione della consistenza

Il salvataggio su MongoDB e la certificazione blockchain costituiscono due operazioni distribuite indipendenti. Poiché non è disponibile una transazione ACID comune alle due tecnologie, il backend svolge il ruolo di orchestratore.

Caso normale:
PENDING -> Blockchain transaction -> CERTIFIED

Caso di errore:
PENDING -> Blockchain unavailable -> FAILED

Recupero:
FAILED -> controllo on-chain -> retry o riallineamento -> CERTIFIED

La soluzione adotta quindi una consistenza eventuale gestita a livello applicativo.

## Containerizzazione e deployment architecture

Docker rende esplicito il deployment dei componenti e rende l'ambiente riproducibile.

Browser
   |
   v
Frontend container :5173
   |
   v
Backend container :3000
   |                  \
   v                   v
MongoDB container    Hardhat container :8545
                          |
                          v
                 DocumentCertification.sol

I container comunicano tramite la rete interna creata automaticamente da Docker Compose. Per questo il backend utilizza i nomi dei servizi come hostname:
mongodb:27017
blockchain:8545

Il browser continua invece a utilizzare le porte pubblicate sulla macchina host (`localhost:5173`, `localhost:3000`).

## Test

Dopo aver avviato il progetto con Docker tramite il comando "docker compose up --build", è possibile verificare che il backend sia attivo effettuando una richiesta all'endpoint "http://localhost:3000/api/health".

La risposta prevista è:

{
"status": "ok",
"service": "hybriddoc-api"
}

I principali test funzionali vengono eseguiti direttamente dall'interfaccia dell'applicazione.

Con la blockchain attiva, il caricamento di un nuovo documento deve portare lo stato della certificazione a "CERTIFIED".

Se la blockchain non è disponibile durante il caricamento, il documento deve essere comunque salvato nel sistema e assumere lo stato "FAILED".

Dopo il ripristino della blockchain, il retry della certificazione deve consentire al documento di passare da "FAILED" a "CERTIFIED".

La verifica di un documento certificato deve restituire esito positivo anche se il file viene rinominato, purché il contenuto rimanga identico.

Se invece il contenuto del documento viene modificato, anche minimamente, viene generato un hash SHA-256 differente e la verifica deve restituire esito negativo.

## Limiti del prototipo

1. HybridDoc utilizza Hardhat come ambiente blockchain locale per lo sviluppo e i test. La soluzione è quindi pensata per un contesto dimostrativo e non per un deployment di produzione.
2. Le transazioni blockchain vengono firmate da un wallet configurato nel backend, che rappresenta il certificatore del sistema. Le chiavi utilizzate appartengono ad account di sviluppo e non costituiscono una soluzione di gestione sicura delle chiavi.
3. Il progetto non utilizza una rete blockchain pubblica o permissioned reale. Un eventuale deployment di produzione richiederebbe una rete persistente, una gestione sicura di chiavi e secret e una configurazione infrastrutturale adeguata.