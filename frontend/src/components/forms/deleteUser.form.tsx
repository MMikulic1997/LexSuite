import { useState } from "react";
import { apiFetch } from "../../api";
import type { User } from "@lexsuite/shared";

export interface DeleteUserFormProps {
  user: User;
  onDeleted: (id: string) => void;
  onCancel: () => void;
}

export const DeleteUserForm = ({
  user,
  onDeleted,
  onCancel,
}: DeleteUserFormProps) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!password) {
      setError("Lozinka je obavezna.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch(`/api/users/${user.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword: password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Greska pri brisanju.");
        return;
      }
      onDeleted(user.id);
    } catch {
      setError("Nije moguce spojiti se na server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <p style={{ fontSize: 13, color: "var(--ink-3)", marginBottom: 24 }}>
        Sigurno zelite obrisati{" "}
        <strong style={{ color: "var(--ink-2)" }}>
          {user.name || user.email}
        </strong>
        ? Unesite svoju admin lozinku za potvrdu.
      </p>

      {error && (
        <div
          style={{
            background: "var(--red-pale)",
            border: "1px solid #FECACA",
            borderRadius: 6,
            padding: "10px 14px",
            marginBottom: 18,
            fontSize: 13,
            color: "var(--red)",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={submit}>
        <div className="form-group" style={{ marginBottom: 24 }}>
          <label>Admin lozinka</label>
          <input
            type="password"
            placeholder="Vasa lozinka"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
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
            style={{
              flex: 1,
              justifyContent: "center",
              background: "var(--red)",
              borderColor: "var(--red)",
            }}
          >
            {loading ? "Brisanje..." : "Obrisi"}
          </button>
        </div>
      </form>
    </>
  );
};
