import { useState } from "react";
import { ErrorBox } from "../ErrorBox";
import { apiFetch } from "../../api";

interface RegisterFormProps {
  onLogin: () => void;
  onShowLogin: () => void;
}

export const RegisterForm = ({ onLogin, onShowLogin }: RegisterFormProps) => {
  const [imeUreda, setImeUreda] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!imeUreda || !email || !password || !confirm) {
      setError("Sva polja su obavezna.");
      return;
    }
    if (password !== confirm) {
      setError("Lozinke se ne podudaraju.");
      return;
    }
    if (password.length < 6) {
      setError("Lozinka mora imati najmanje 6 znakova.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imeUreda, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Greska pri registraciji.");
        return;
      }
      localStorage.setItem("lexsuite_token", data.token);
      onLogin();
    } catch {
      setError("Nije moguce spojiti se na server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 12,
        padding: "32px 32px 28px",
        boxShadow: "0 8px 40px rgba(0,0,0,.35), 0 2px 8px rgba(0,0,0,.2)",
      }}
    >
      <h1
        style={{
          fontSize: 18,
          fontWeight: 600,
          color: "var(--ink)",
          marginBottom: 6,
        }}
      >
        Registracija
      </h1>
      <p style={{ fontSize: 13, color: "var(--ink-3)", marginBottom: 24 }}>
        Otvorite novi ured
      </p>
      <ErrorBox msg={error} />
      <form onSubmit={submit}>
        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Ime ureda</label>
          <input
            type="text"
            placeholder="npr. Odvjetnicki ured Horvat"
            value={imeUreda}
            onChange={(e) => setImeUreda(e.target.value)}
            autoFocus
            disabled={loading}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Email</label>
          <input
            type="email"
            placeholder="vas@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={loading}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Lozinka</label>
          <input
            type="password"
            placeholder="--------"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            disabled={loading}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 24 }}>
          <label>Potvrda lozinke</label>
          <input
            type="password"
            placeholder="--------"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          style={{
            width: "100%",
            justifyContent: "center",
            fontSize: 14,
            padding: "10px 0",
          }}
        >
          {loading ? "Registracija..." : "Registriraj se"}
        </button>
      </form>
      <p
        style={{
          textAlign: "center",
          marginTop: 20,
          fontSize: 13,
          color: "var(--ink-3)",
        }}
      >
        Vec imate racun?{" "}
        <button
          onClick={onShowLogin}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--blue)",
            fontWeight: 600,
            fontSize: 13,
            padding: 0,
          }}
        >
          Prijavite se
        </button>
      </p>
    </div>
  );
};
