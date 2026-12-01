import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  apiRequest,
  getToken,
  removeToken
} from "../lib/api.jsx";

export default function Dashboard() {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDocuments() {
    try {
      const data = await apiRequest("/documents", {
        headers: {
          Authorization: `Bearer ${getToken()}`
        }
      });

      setDocuments(data.documents || []);
    } catch (error) {
      setError(error.message);
    }
  }

  useEffect(() => {
    loadDocuments();
  }, []);

  async function handleUpload(event) {
    event.preventDefault();

    if (!file) {
      setError("Seleziona un file.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    const formData = new FormData();

    formData.append("file", file);
    formData.append("description", description);

    try {
      const data = await apiRequest("/documents", {
        method: "POST",

        headers: {
          Authorization: `Bearer ${getToken()}`
        },

        body: formData
      });

      setMessage(data.message);

      setFile(null);
      setDescription("");

      await loadDocuments();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function retryCertification(documentId) {
    setError("");
    setMessage("");

    try {
      const data = await apiRequest(
        `/documents/${documentId}/retry-certification`,
        {
          method: "POST",

          headers: {
            Authorization: `Bearer ${getToken()}`
          }
        }
      );

      setMessage(data.message);

      await loadDocuments();
    } catch (error) {
      setError(error.message);
    }
  }

  function logout() {
    removeToken();
    navigate("/login");
  }

  return (
    <div>
      <header>
        <h1>HybridDoc</h1>

        <p>
          Blockchain + NoSQL Document Certification
        </p>

        <button onClick={() => navigate("/verify")}>
          Verifica documento
        </button>

        {" "}

        <button onClick={logout}>
          Logout
        </button>
      </header>

      <hr />

      <section>
        <h2>Certifica un documento</h2>

        <form onSubmit={handleUpload}>
          <div>
            <label>File</label>
            <br />

            <input
              type="file"
              onChange={(event) =>
                setFile(event.target.files[0])
              }
              required
            />
          </div>

          <br />

          <div>
            <label>Descrizione</label>
            <br />

            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Descrizione opzionale"
            />
          </div>

          <br />

          <button
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Certificazione in corso..."
              : "Carica e certifica"}
          </button>
        </form>

        {message && (
          <p style={{ color: "green" }}>
            {message}
          </p>
        )}

        {error && (
          <p style={{ color: "red" }}>
            {error}
          </p>
        )}
      </section>

      <hr />

      <section>
        <h2>I miei documenti</h2>

        {documents.length === 0 ? (
          <p>Nessun documento presente.</p>
        ) : (
          documents.map((document) => (
            <div
              key={document.id || document._id}
              style={{
                border: "1px solid #ccc",
                padding: "15px",
                marginBottom: "10px"
              }}
            >
              <h3>
                {document.filename}
              </h3>

              {document.description && (
                <p>
                  {document.description}
                </p>
              )}

              <p>
                Stato:{" "}
                <strong>
                  {document.status}
                </strong>
              </p>

              <p>
                SHA-256:
                <br />
                <code>
                  {document.sha256}
                </code>
              </p>

              {document.blockchain?.transactionHash && (
                <p>
                  Transaction hash:
                  <br />
                  <code>
                    {
                      document.blockchain
                        .transactionHash
                    }
                  </code>
                </p>
              )}

              {document.status === "FAILED" && (
                <button
                  onClick={() =>
                    retryCertification(
                      document.id || document._id
                    )
                  }
                >
                  Riprova certificazione
                </button>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}