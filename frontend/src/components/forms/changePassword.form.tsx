import { useState } from "react";
import { apiFetch } from "../../api";

export interface ChangePasswordFormProps {
  onSuccess: () => void;
  onCancel: () => void;
}

export const ChangePasswordForm = ({
  onSuccess,
  onCancel,
}: ChangePasswordFormProps) => {
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.current || !form.next || !form.confirm) {
      setError("Sva polja su obavezna.");
      return;
    }
    if (form.next !== form.confirm) {
      setError("Nova lozinka i potvrda se ne podudaraju.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/auth/change-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.current,
          newPassword: form.next,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Greska pri promjeni lozinke.");
        return;
      }
      setSuccess(true);
      setTimeout(() => onSuccess(), 2000);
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
        boxShadow: "var(--shadow)",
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
        Promjena lozinke
      </h1>
      <p style={{ fontSize: 13, color: "var(--ink-3)", marginBottom: 24 }}>
        Unesite trenutnu i novu lozinku
      </p>

      {error && (
        <div
          style={{
            background: "var(--red-pale)",
            border: "1px solid #FECACA",
            borderRadius: 6,
            padding: "10px 14px",
            marginBottom: 20,
            fontSize: 13,
            color: "var(--red)",
          }}
        >
          {error}
        </div>
      )}

      {success ? (
        <div
          style={{
            background: "var(--green-pale)",
            border: "1px solid var(--green)",
            borderRadius: 6,
            padding: "14px",
            textAlign: "center",
            fontSize: 14,
            color: "var(--green)",
            fontWeight: 500,
          }}
        >
          Lozinka uspjesno promijenjena
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label>Trenutna lozinka</label>
            <input
              type="password"
              placeholder="--------"
              value={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.value })}
              autoFocus
              autoComplete="current-password"
              disabled={loading}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label>Nova lozinka</label>
            <input
              type="password"
              placeholder="--------"
              value={form.next}
              onChange={(e) => setForm({ ...form, next: e.target.value })}
              autoComplete="new-password"
              disabled={loading}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 28 }}>
            <label>Potvrda nove lozinke</label>
            <input
              type="password"
              placeholder="--------"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              autoComplete="new-password"
              disabled={loading}
            />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onCancel}
              disabled={loading}
              style={{ flex: 1, justifyContent: "center" }}
            >
              Odustani
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ flex: 2, justifyContent: "center", fontSize: 14 }}
            >
              {loading ? "Spremanje..." : "Spremi lozinku"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
