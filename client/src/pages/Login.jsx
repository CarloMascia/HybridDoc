import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  apiRequest,
  setToken
} from "../lib/api.jsx";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          email,
          password
        })
      });

      setToken(data.token);

      navigate("/dashboard");

    } catch (error) {
      setError(error.message);

    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>HybridDoc</h1>

      <p>
        Blockchain + NoSQL Document Certification
      </p>

      <h2>Login</h2>

      <form onSubmit={handleSubmit}>

        <div>
          <label>Email</label>
          <br />

          <input
            type="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
          />
        </div>

        <div>
          <label>Password</label>
          <br />

          <input
            type="password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            required
          />
        </div>

        {error && (
          <p style={{ color: "red" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
        >
          {loading ? "Accesso..." : "Accedi"}
        </button>

      </form>

      <p>
        Non hai un account?{" "}
        <Link to="/register">
          Registrati
        </Link>
      </p>

      <p>
        <Link to="/verify">
          Verifica un documento
        </Link>
      </p>
    </div>
  );
}