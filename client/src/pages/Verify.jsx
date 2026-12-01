import { useState } from "react";
import { Link } from "react-router-dom";

import { apiRequest } from "../lib/api.jsx";

export default function Verify() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleVerify(event) {
    event.preventDefault();

    if (!file) {
      setError("Seleziona un documento.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();

    formData.append("file", file);

    try {
      const data = await apiRequest(
        "/documents/verify/blockchain",
        {
          method: "POST",
          body: formData
        }
      );

      setResult(data);

    } catch (error) {
      setError(error.message);

    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>HybridDoc</h1>

      <h2>Verifica documento</h2>

      <p>
        Seleziona un documento per verificare
        se il suo hash SHA-256 è registrato
        sulla blockchain.
      </p>

      <form onSubmit={handleVerify}>
        <input
          type="file"
          onChange={(event) => {
            setFile(event.target.files[0]);
            setResult(null);
            setError("");
          }}
          required
        />

        <br />
        <br />

        <button
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Verifica in corso..."
            : "Verifica sulla blockchain"}
        </button>
      </form>

      {error && (
        <p style={{ color: "red" }}>
          {error}
        </p>
      )}

      {result && (
        <div
          style={{
            marginTop: "25px",
            padding: "20px",
            border: "1px solid #ccc"
          }}
        >
          {result.certified ? (
            <>
              <h2 style={{ color: "green" }}>
                Documento certificato
              </h2>

              <p>
                Il documento risulta registrato
                sulla blockchain.
              </p>

              <p>
                <strong>SHA-256:</strong>
                <br />

                <code>
                  {result.sha256}
                </code>
              </p>

              {result.blockchain && (
                <>
                  <p>
                    <strong>Certificatore:</strong>
                    <br />

                    <code>
                      {result.blockchain.certifier}
                    </code>
                  </p>

                  <p>
                    <strong>
                      Data certificazione:
                    </strong>
                    <br />

                    {result.blockchain.certifiedAt}
                  </p>

                  <p>
                    <strong>
                      Smart Contract:
                    </strong>
                    <br />

                    <code>
                      {
                        result.blockchain
                          .contractAddress
                      }
                    </code>
                  </p>
                </>
              )}
            </>
          ) : (
            <>
              <h2 style={{ color: "red" }}>
                Documento non certificato
              </h2>

              <p>
                L'hash del documento non è presente
                sulla blockchain.
              </p>

              <p>
                <strong>SHA-256:</strong>
                <br />

                <code>
                  {result.sha256}
                </code>
              </p>
            </>
          )}
        </div>
      )}

      <br />

      <Link to="/dashboard">
        Torna alla dashboard
      </Link>
    </div>
  );
}